from __future__ import annotations

import re
from typing import Any

import numpy as np
from flask import Flask, jsonify, request
from flask_cors import CORS
from sympy import Poly, Symbol, sympify
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)


app = Flask(__name__)
CORS(app)

TRANSFORMATIONS = standard_transformations + (
    implicit_multiplication_application,
    convert_xor,
)


def error_response(message: str, status_code: int = 400):
    return jsonify({"error": message}), status_code


def format_complex(real_value: float, imag_value: float) -> dict[str, float | bool]:
    cleaned_real = 0.0 if np.isclose(real_value, 0.0) else real_value
    cleaned_imag = 0.0 if np.isclose(imag_value, 0.0) else imag_value
    return {
        "real": float(cleaned_real),
        "imag": float(cleaned_imag),
        "isReal": bool(np.isclose(cleaned_imag, 0.0)),
    }


def detect_variable(equation: str, provided_variable: str | None) -> str:
    if provided_variable:
        variable = provided_variable.strip()
        if not re.fullmatch(r"[A-Za-z]", variable):
            raise ValueError("Variable must be a single alphabetic character.")
        return variable

    matches = re.findall(r"[A-Za-z]", equation)
    unique_matches = sorted(set(matches))
    if not unique_matches:
        return "x"
    if len(unique_matches) > 1:
        raise ValueError(
            "Please provide a single variable name when the equation contains multiple letters."
        )
    return unique_matches[0]


def parse_equation(equation: str, variable_name: str):
    variable = Symbol(variable_name)
    local_scope = {variable_name: variable}

    normalized = equation.replace(" ", "")
    normalized = re.sub(r"(?<=\d)(?=[A-Za-z(])", "*", normalized)
    if normalized.count("=") > 1:
        raise ValueError("Equation can contain only one '=' sign.")

    if "=" in normalized:
        left_side, right_side = normalized.split("=", maxsplit=1)
        if not left_side or not right_side:
            raise ValueError("Both sides of the equation must contain an expression.")
        left_expr = parse_expr(left_side, transformations=TRANSFORMATIONS, local_dict=local_scope)
        right_expr = parse_expr(
            right_side, transformations=TRANSFORMATIONS, local_dict=local_scope
        )
        expression = left_expr - right_expr
    else:
        expression = parse_expr(normalized, transformations=TRANSFORMATIONS, local_dict=local_scope)

    expanded = sympify(expression).expand()
    try:
        polynomial = Poly(expanded, variable)
    except Exception as exc:
        raise ValueError("The expression is not a valid polynomial in the selected variable.") from exc

    if polynomial.is_zero:
        raise ValueError("The equation simplifies to zero and has infinitely many solutions.")

    return polynomial, variable


def validate_coefficients(payload: dict[str, Any]) -> list[float]:
    coefficients = payload.get("coefficients")
    if not isinstance(coefficients, list):
        raise ValueError("`coefficients` must be a list of numbers.")
    if len(coefficients) < 2:
        raise ValueError("At least two coefficients are required.")

    try:
        normalized = [float(value) for value in coefficients]
    except (TypeError, ValueError) as exc:
        raise ValueError("All coefficients must be valid numbers.") from exc

    if all(np.isclose(value, 0.0) for value in normalized):
        raise ValueError("At least one coefficient must be non-zero.")

    while len(normalized) > 1 and np.isclose(normalized[0], 0.0):
        normalized.pop(0)

    return normalized


def solve_polynomial_from_coefficients(coefficients: list[float]) -> dict[str, Any]:
    roots = np.roots(coefficients)
    return {
        "degree": len(coefficients) - 1,
        "coefficients": coefficients,
        "roots": [format_complex(float(np.real(root)), float(np.imag(root))) for root in roots],
    }


def solve_polynomial_from_equation(equation: str, variable_name: str | None) -> dict[str, Any]:
    if not equation or not equation.strip():
        raise ValueError("Equation is required.")

    selected_variable = detect_variable(equation, variable_name)
    polynomial, variable = parse_equation(equation, selected_variable)
    coefficients = [float(coefficient) for coefficient in polynomial.all_coeffs()]
    roots = polynomial.nroots()

    return {
        "variable": str(variable),
        "normalizedEquation": f"{polynomial.as_expr()} = 0",
        "degree": int(polynomial.degree()),
        "coefficients": coefficients,
        "roots": [format_complex(float(root.as_real_imag()[0]), float(root.as_real_imag()[1])) for root in roots],
    }


def validate_linear_system(payload: dict[str, Any]) -> tuple[np.ndarray, np.ndarray]:
    matrix = payload.get("matrix")
    constants = payload.get("constants")

    if not isinstance(matrix, list) or not matrix:
        raise ValueError("`matrix` must be a non-empty 2D array.")
    if not isinstance(constants, list) or not constants:
        raise ValueError("`constants` must be a non-empty array.")

    try:
        coefficient_matrix = np.array(matrix, dtype=float)
        constant_vector = np.array(constants, dtype=float)
    except (TypeError, ValueError) as exc:
        raise ValueError("Matrix and constants must contain only numeric values.") from exc

    if coefficient_matrix.ndim != 2:
        raise ValueError("`matrix` must be a 2D array.")
    row_count, column_count = coefficient_matrix.shape
    if row_count != column_count:
        raise ValueError("The coefficient matrix must be square.")
    if constant_vector.shape != (row_count,):
        raise ValueError("Constants vector length must match the matrix size.")

    return coefficient_matrix, constant_vector


def gauss_jordan_method(matrix: np.ndarray, constants: np.ndarray) -> dict[str, Any]:
    augmented = np.hstack([matrix.astype(float), constants.reshape(-1, 1)])
    size = len(constants)
    steps: list[str] = []

    for pivot_index in range(size):
        max_row = pivot_index + np.argmax(np.abs(augmented[pivot_index:, pivot_index]))
        if np.isclose(augmented[max_row, pivot_index], 0.0):
            raise ValueError("The system does not have a unique solution.")
        if max_row != pivot_index:
            augmented[[pivot_index, max_row]] = augmented[[max_row, pivot_index]]
            steps.append(f"Swapped row {pivot_index + 1} with row {max_row + 1}.")

        pivot = augmented[pivot_index, pivot_index]
        augmented[pivot_index] = augmented[pivot_index] / pivot
        steps.append(f"Normalized row {pivot_index + 1}.")

        for row_index in range(size):
            if row_index == pivot_index:
                continue
            factor = augmented[row_index, pivot_index]
            augmented[row_index] -= factor * augmented[pivot_index]
            steps.append(
                f"Eliminated variable in row {row_index + 1} using row {pivot_index + 1}."
            )

    return {
        "method": "Gauss-Jordan",
        "solution": augmented[:, -1].round(10).tolist(),
        "reducedMatrix": augmented.round(10).tolist(),
        "steps": steps,
    }


def gaussian_elimination_method(matrix: np.ndarray, constants: np.ndarray) -> dict[str, Any]:
    upper = matrix.astype(float).copy()
    rhs = constants.astype(float).copy()
    size = len(rhs)
    steps: list[str] = []

    for pivot_index in range(size):
        max_row = pivot_index + np.argmax(np.abs(upper[pivot_index:, pivot_index]))
        if np.isclose(upper[max_row, pivot_index], 0.0):
            raise ValueError("The system does not have a unique solution.")
        if max_row != pivot_index:
            upper[[pivot_index, max_row]] = upper[[max_row, pivot_index]]
            rhs[[pivot_index, max_row]] = rhs[[max_row, pivot_index]]
            steps.append(f"Swapped row {pivot_index + 1} with row {max_row + 1}.")

        for row_index in range(pivot_index + 1, size):
            factor = upper[row_index, pivot_index] / upper[pivot_index, pivot_index]
            upper[row_index, pivot_index:] -= factor * upper[pivot_index, pivot_index:]
            rhs[row_index] -= factor * rhs[pivot_index]
            steps.append(
                f"Updated row {row_index + 1} with elimination factor {factor:.6f}."
            )

    solution = np.zeros(size)
    for row_index in range(size - 1, -1, -1):
        subtotal = np.dot(upper[row_index, row_index + 1 :], solution[row_index + 1 :])
        solution[row_index] = (rhs[row_index] - subtotal) / upper[row_index, row_index]

    return {
        "method": "Gaussian Elimination",
        "solution": solution.round(10).tolist(),
        "upperTriangularMatrix": upper.round(10).tolist(),
        "transformedConstants": rhs.round(10).tolist(),
        "steps": steps,
    }


def iterative_method(
    matrix: np.ndarray,
    constants: np.ndarray,
    initial_guess: list[float] | None,
    tolerance: float,
    max_iterations: int,
    method_name: str,
) -> dict[str, Any]:
    size = len(constants)
    guess = np.zeros(size) if initial_guess is None else np.array(initial_guess, dtype=float)

    if guess.shape != (size,):
        raise ValueError("Initial guess length must match the matrix size.")
    if np.any(np.isclose(np.diag(matrix), 0.0)):
        raise ValueError("Diagonal values must be non-zero for iterative methods.")

    iterations: list[dict[str, Any]] = []
    current = guess.copy()

    for iteration in range(1, max_iterations + 1):
        previous = current.copy()

        for row_index in range(size):
            lower_sum = np.dot(matrix[row_index, :row_index], current[:row_index])
            upper_values = current if method_name == "Gauss-Seidel" else previous
            upper_sum = np.dot(matrix[row_index, row_index + 1 :], upper_values[row_index + 1 :])
            current[row_index] = (constants[row_index] - lower_sum - upper_sum) / matrix[row_index, row_index]

        error = np.linalg.norm(current - previous, ord=np.inf)
        iterations.append(
            {
                "iteration": iteration,
                "values": current.round(10).tolist(),
                "error": float(error),
            }
        )

        if error < tolerance:
            return {
                "method": method_name,
                "solution": current.round(10).tolist(),
                "iterations": iterations,
                "converged": True,
                "tolerance": tolerance,
            }

    return {
        "method": method_name,
        "solution": current.round(10).tolist(),
        "iterations": iterations,
        "converged": False,
        "tolerance": tolerance,
    }


def jacobi_method(
    matrix: np.ndarray,
    constants: np.ndarray,
    initial_guess: list[float] | None,
    tolerance: float,
    max_iterations: int,
) -> dict[str, Any]:
    size = len(constants)
    guess = np.zeros(size) if initial_guess is None else np.array(initial_guess, dtype=float)

    if guess.shape != (size,):
        raise ValueError("Initial guess length must match the matrix size.")
    if np.any(np.isclose(np.diag(matrix), 0.0)):
        raise ValueError("Diagonal values must be non-zero for Jacobi method.")

    iterations: list[dict[str, Any]] = []
    current = guess.copy()

    for iteration in range(1, max_iterations + 1):
        next_values = np.zeros(size)
        for row_index in range(size):
            sigma = np.dot(matrix[row_index, :row_index], current[:row_index]) + np.dot(
                matrix[row_index, row_index + 1 :], current[row_index + 1 :]
            )
            next_values[row_index] = (constants[row_index] - sigma) / matrix[row_index, row_index]

        error = np.linalg.norm(next_values - current, ord=np.inf)
        iterations.append(
            {
                "iteration": iteration,
                "values": next_values.round(10).tolist(),
                "error": float(error),
            }
        )
        current = next_values

        if error < tolerance:
            return {
                "method": "Jacobi",
                "solution": current.round(10).tolist(),
                "iterations": iterations,
                "converged": True,
                "tolerance": tolerance,
            }

    return {
        "method": "Jacobi",
        "solution": current.round(10).tolist(),
        "iterations": iterations,
        "converged": False,
        "tolerance": tolerance,
    }


def lu_decomposition_method(matrix: np.ndarray, constants: np.ndarray) -> dict[str, Any]:
    size = len(constants)
    lower = np.zeros((size, size))
    upper = np.zeros((size, size))

    for row_index in range(size):
        lower[row_index, row_index] = 1.0

        for column_index in range(row_index, size):
            total = sum(lower[row_index, k] * upper[k, column_index] for k in range(row_index))
            upper[row_index, column_index] = matrix[row_index, column_index] - total

        for column_index in range(row_index + 1, size):
            if np.isclose(upper[row_index, row_index], 0.0):
                raise ValueError("LU decomposition failed because of a zero pivot.")
            total = sum(lower[column_index, k] * upper[k, row_index] for k in range(row_index))
            lower[column_index, row_index] = (
                matrix[column_index, row_index] - total
            ) / upper[row_index, row_index]

    y = np.zeros(size)
    for row_index in range(size):
        y[row_index] = constants[row_index] - np.dot(lower[row_index, :row_index], y[:row_index])

    solution = np.zeros(size)
    for row_index in range(size - 1, -1, -1):
        subtotal = np.dot(upper[row_index, row_index + 1 :], solution[row_index + 1 :])
        solution[row_index] = (y[row_index] - subtotal) / upper[row_index, row_index]

    return {
        "method": "LU Decomposition",
        "solution": solution.round(10).tolist(),
        "lowerMatrix": lower.round(10).tolist(),
        "upperMatrix": upper.round(10).tolist(),
    }


@app.get("/api/health")
def health_check():
    return jsonify({"status": "ok"})


@app.post("/api/polynomial/coefficients")
def solve_with_coefficients():
    payload = request.get_json(silent=True) or {}
    try:
        coefficients = validate_coefficients(payload)
        return jsonify(solve_polynomial_from_coefficients(coefficients))
    except ValueError as exc:
        return error_response(str(exc))


@app.post("/api/polynomial/equation")
def solve_with_equation():
    payload = request.get_json(silent=True) or {}
    try:
        result = solve_polynomial_from_equation(
            payload.get("equation", ""),
            payload.get("variable"),
        )
        return jsonify(result)
    except ValueError as exc:
        return error_response(str(exc))


@app.post("/api/linear/gauss-jordan")
def gauss_jordan_route():
    payload = request.get_json(silent=True) or {}
    try:
        matrix, constants = validate_linear_system(payload)
        return jsonify(gauss_jordan_method(matrix, constants))
    except ValueError as exc:
        return error_response(str(exc))


@app.post("/api/linear/gaussian-elimination")
def gaussian_elimination_route():
    payload = request.get_json(silent=True) or {}
    try:
        matrix, constants = validate_linear_system(payload)
        return jsonify(gaussian_elimination_method(matrix, constants))
    except ValueError as exc:
        return error_response(str(exc))


@app.post("/api/linear/gauss-seidel")
def gauss_seidel_route():
    payload = request.get_json(silent=True) or {}
    try:
        matrix, constants = validate_linear_system(payload)
        tolerance = float(payload.get("tolerance", 1e-6))
        max_iterations = int(payload.get("maxIterations", 25))
        initial_guess = payload.get("initialGuess")
        return jsonify(
            iterative_method(
                matrix,
                constants,
                initial_guess,
                tolerance,
                max_iterations,
                "Gauss-Seidel",
            )
        )
    except ValueError as exc:
        return error_response(str(exc))


@app.post("/api/linear/jacobi")
def jacobi_route():
    payload = request.get_json(silent=True) or {}
    try:
        matrix, constants = validate_linear_system(payload)
        tolerance = float(payload.get("tolerance", 1e-6))
        max_iterations = int(payload.get("maxIterations", 25))
        initial_guess = payload.get("initialGuess")
        return jsonify(jacobi_method(matrix, constants, initial_guess, tolerance, max_iterations))
    except ValueError as exc:
        return error_response(str(exc))


@app.post("/api/linear/lu-decomposition")
def lu_decomposition_route():
    payload = request.get_json(silent=True) or {}
    try:
        matrix, constants = validate_linear_system(payload)
        return jsonify(lu_decomposition_method(matrix, constants))
    except ValueError as exc:
        return error_response(str(exc))


if __name__ == "__main__":
    app.run(debug=True, port=5000)
