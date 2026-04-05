import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Link, NavLink, Route, Routes } from "react-router-dom";
import Footer from "./components/Footer";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
const STORAGE_THEME_KEY = "api-solver-theme";

const navigationItems = [
  { path: "/", label: "Home" },
  { path: "/equation-solver", label: "Equation Solver" },
  { path: "/gauss-elimination", label: "Gauss Elimination" },
  { path: "/gauss-jordan", label: "Gauss Jordan" },
  { path: "/factorization-method", label: "Factorization" },
  { path: "/iterative-methods", label: "Iterative Methods" }
];

const landingCards = [
  {
    path: "/equation-solver",
    title: "Polynomial And Linear Equation Solver",
    category: "Single Equation",
    description:
      "Solve polynomial equations, simple linear equations, and expression-based inputs such as x^4=5 or a^6=8 using direct parsing and root computation."
  },
  {
    path: "/gauss-elimination",
    title: "Gauss Elimination Method",
    category: "Direct Method",
    description:
      "Transform the coefficient matrix into upper triangular form and apply back substitution to solve a system of linear equations."
  },
  {
    path: "/gauss-jordan",
    title: "Gauss Jordan Method",
    category: "Direct Method",
    description:
      "Reduce the augmented matrix to reduced row-echelon form to obtain the complete solution directly from the final matrix."
  },
  {
    path: "/factorization-method",
    title: "Factorization Method",
    category: "Direct Method",
    description:
      "Use LU factorization to decompose the matrix into lower and upper parts, then solve the system through forward and backward substitution."
  },
  {
    path: "/iterative-methods",
    title: "Iterative Methods Of Solutions",
    category: "Iterative Family",
    description:
      "Compare iterative approaches that start from an initial guess and improve the answer step by step until the required tolerance is reached."
  },
  {
    path: "/jacobi-iteration",
    title: "Jacobi's Iteration Method",
    category: "Iterative Method",
    description:
      "Update each variable using only the values from the previous iteration and inspect the convergence history."
  },
  {
    path: "/gauss-seidel",
    title: "Gauss-Seidal Iteration Method",
    category: "Iterative Method",
    description:
      "Use the latest available values during each iteration to improve convergence for suitable diagonally dominant systems."
  }
];

const systemExample = {
  matrixText: "10, -1, 2, 0\n-1, 11, -1, 3\n2, -1, 10, -1\n0, 3, -1, 8",
  constantsText: "6, 25, -11, 15",
  initialGuessText: "0, 0, 0, 0",
  tolerance: "0.000001",
  maxIterations: "20"
};

function formatNumber(value) {
  return Number(value).toFixed(6).replace(/\.?0+$/, "");
}

function formatComplex(root) {
  if (root.isReal) {
    return formatNumber(root.real);
  }

  const sign = root.imag >= 0 ? "+" : "-";
  return `${formatNumber(root.real)} ${sign} ${formatNumber(Math.abs(root.imag))}i`;
}

function parseMatrix(text) {
  return text
    .trim()
    .split("\n")
    .map((row) => row.split(",").map((value) => Number(value.trim())));
}

function parseVector(text) {
  return text
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .map(Number);
}

async function postJson(endpoint, payload) {
  let response;

  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
  } catch {
    throw new Error(
      "Backend connection failed. Start the Flask server on http://localhost:5000 and try again."
    );
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(data.error || "The request could not be completed.");
  }

  return data;
}

function ThemeToggle({ theme, onToggle }) {
  return (
    <button type="button" className="theme-toggle" onClick={onToggle} aria-label="Toggle theme">
      <span className="theme-toggle-track">
        <span className={`theme-toggle-thumb ${theme === "dark" ? "theme-toggle-thumb-dark" : ""}`} />
      </span>
      <span>{theme === "dark" ? "Dark Mode" : "Light Mode"}</span>
    </button>
  );
}

function Layout({ children, theme, onToggleTheme }) {
  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="topbar-main">
          <Link className="brand" to="/">
            <span className="brand-mark">NM</span>
            <div>
              <p>Numerical Methods Portal</p>
              <span>Formal solver suite for equations and linear systems</span>
            </div>
          </Link>

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>

        <nav className="navbar">
          {navigationItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                isActive ? "nav-link nav-link-active" : "nav-link"
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main>{children}</main>
      <Footer />
    </div>
  );
}

function PageHero({ eyebrow, title, description, actions }) {
  return (
    <section className="page-hero">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="hero-copy">{description}</p>
      {actions ? <div className="hero-actions">{actions}</div> : null}
    </section>
  );
}

function OverviewPage() {
  return (
    <div className="page-grid">
      <PageHero
        eyebrow="Numerical Methods Website"
        title="Choose the exact equation solver or linear-system method you need"
        description="This landing page introduces all major solver types included in the project: polynomial and linear equation solving, Gauss Elimination Method, Gauss Jordan Method, Factorization Method, Iterative Methods of Solutions, Jacobi's Iteration Method, and Gauss-Seidal iteration method."
        actions={
          <>
            <Link className="hero-button" to="/equation-solver">
              Open Equation Solver
            </Link>
            <Link className="hero-button hero-button-light" to="/iterative-methods">
              Explore Iterative Methods
            </Link>
          </>
        }
      />

      <section className="feature-grid">
        {landingCards.map((card) => (
          <article key={card.path} className="info-card solver-card">
            <span className="card-tag">{card.category}</span>
            <h2>{card.title}</h2>
            <p>{card.description}</p>
            <Link className="card-button" to={card.path}>
              Open Solver
            </Link>
          </article>
        ))}
      </section>
    </div>
  );
}

function EquationSolverPage() {
  const [mode, setMode] = useState("equation");
  const [equation, setEquation] = useState("x^4+0x^3+0x^2+0x=5");
  const [variable, setVariable] = useState("x");
  const [coefficients, setCoefficients] = useState("1, 0, 0, 0, -5");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const data =
        mode === "equation"
          ? await postJson("/polynomial/equation", { equation, variable })
          : await postJson("/polynomial/coefficients", {
              coefficients: parseVector(coefficients)
            });
      setResult(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-grid">
      <PageHero
        eyebrow="Equation Solver"
        title="Solve polynomial equations and single-variable linear equations"
        description="Enter an equation directly or provide coefficients. Examples include x^4+0x^3+0x^2+0x=5, a^6=8, and standard first-degree equations."
      />

      <section className="panel">
        <div className="mode-switch">
          <button
            type="button"
            className={mode === "equation" ? "switch-active" : ""}
            onClick={() => setMode("equation")}
          >
            Expression Input
          </button>
          <button
            type="button"
            className={mode === "coefficients" ? "switch-active" : ""}
            onClick={() => setMode("coefficients")}
          >
            Coefficient Input
          </button>
        </div>

        <form onSubmit={handleSubmit} className="solver-form">
          {mode === "equation" ? (
            <>
              <label htmlFor="equation">Equation</label>
              <input
                id="equation"
                type="text"
                value={equation}
                onChange={(event) => setEquation(event.target.value)}
                placeholder="Example: a^6=8"
              />

              <label htmlFor="variable">Variable</label>
              <input
                id="variable"
                type="text"
                maxLength={1}
                value={variable}
                onChange={(event) => setVariable(event.target.value)}
                placeholder="Example: x"
              />
            </>
          ) : (
            <>
              <label htmlFor="coefficients">Coefficients</label>
              <input
                id="coefficients"
                type="text"
                value={coefficients}
                onChange={(event) => setCoefficients(event.target.value)}
                placeholder="Example: 1, 0, 0, 0, -5"
              />
            </>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Computing..." : "Solve"}
          </button>
        </form>

        {error ? <p className="error-box">{error}</p> : null}

        {result ? (
          <section className="results-card">
            <h2>Computed Result</h2>
            <p>Degree: {result.degree}</p>
            {result.variable ? <p>Variable: {result.variable}</p> : null}
            {result.normalizedEquation ? (
              <p>Normalized form: {result.normalizedEquation}</p>
            ) : null}
            <p>Coefficients: {result.coefficients.join(", ")}</p>
            <ul className="result-list">
              {result.roots.map((root, index) => (
                <li key={`${root.real}-${root.imag}-${index}`}>
                  Root {index + 1}: {formatComplex(root)}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </section>
    </div>
  );
}

function MethodPage({
  eyebrow,
  title,
  description,
  endpoint,
  showIterationFields = false
}) {
  const [matrixText, setMatrixText] = useState(systemExample.matrixText);
  const [constantsText, setConstantsText] = useState(systemExample.constantsText);
  const [initialGuessText, setInitialGuessText] = useState(systemExample.initialGuessText);
  const [tolerance, setTolerance] = useState(systemExample.tolerance);
  const [maxIterations, setMaxIterations] = useState(systemExample.maxIterations);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const payload = {
        matrix: parseMatrix(matrixText),
        constants: parseVector(constantsText)
      };

      if (showIterationFields) {
        payload.initialGuess = parseVector(initialGuessText);
        payload.tolerance = Number(tolerance);
        payload.maxIterations = Number(maxIterations);
      }

      const data = await postJson(endpoint, payload);
      setResult(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-grid">
      <PageHero eyebrow={eyebrow} title={title} description={description} />

      <section className="panel">
        <form onSubmit={handleSubmit} className="solver-form">
          <label htmlFor={`${endpoint}-matrix`}>Coefficient matrix</label>
          <textarea
            id={`${endpoint}-matrix`}
            rows={6}
            value={matrixText}
            onChange={(event) => setMatrixText(event.target.value)}
          />

          <label htmlFor={`${endpoint}-constants`}>Constants vector</label>
          <input
            id={`${endpoint}-constants`}
            type="text"
            value={constantsText}
            onChange={(event) => setConstantsText(event.target.value)}
          />

          {showIterationFields ? (
            <>
              <label htmlFor={`${endpoint}-guess`}>Initial guess</label>
              <input
                id={`${endpoint}-guess`}
                type="text"
                value={initialGuessText}
                onChange={(event) => setInitialGuessText(event.target.value)}
              />

              <label htmlFor={`${endpoint}-tolerance`}>Tolerance</label>
              <input
                id={`${endpoint}-tolerance`}
                type="number"
                step="0.000001"
                value={tolerance}
                onChange={(event) => setTolerance(event.target.value)}
              />

              <label htmlFor={`${endpoint}-iterations`}>Maximum iterations</label>
              <input
                id={`${endpoint}-iterations`}
                type="number"
                value={maxIterations}
                onChange={(event) => setMaxIterations(event.target.value)}
              />
            </>
          ) : null}

          <button type="submit" disabled={loading}>
            {loading ? "Solving..." : "Solve System"}
          </button>
        </form>

        {error ? <p className="error-box">{error}</p> : null}

        {result ? <MethodResult result={result} /> : null}
      </section>
    </div>
  );
}

function MethodResult({ result }) {
  const matrixEntries = useMemo(
    () =>
      [
        ["Reduced Matrix", result.reducedMatrix],
        ["Upper Triangular Matrix", result.upperTriangularMatrix],
        ["Lower Matrix", result.lowerMatrix],
        ["Upper Matrix", result.upperMatrix]
      ].filter(([, value]) => Boolean(value)),
    [result]
  );

  return (
    <section className="results-card">
      <h2>{result.method} Result</h2>
      <p>Solution: {result.solution.join(", ")}</p>
      {"converged" in result ? <p>Converged: {result.converged ? "Yes" : "No"}</p> : null}

      {result.iterations ? (
        <div className="iteration-list">
          {result.iterations.slice(0, 20).map((entry) => (
            <article key={entry.iteration} className="iteration-card">
              <strong>Iteration {entry.iteration}</strong>
              <span>Values: {entry.values.join(", ")}</span>
              <span>Error: {entry.error}</span>
            </article>
          ))}
        </div>
      ) : null}

      {result.steps ? (
        <ul className="result-list">
          {result.steps.slice(0, 10).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      ) : null}

      {matrixEntries.map(([label, matrix]) => (
        <div key={label} className="matrix-block">
          <h3>{label}</h3>
          <div className="matrix-grid">
            {matrix.map((row, rowIndex) => (
              <div key={`${label}-${rowIndex}`} className="matrix-row">
                {row.join(", ")}
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function IterativeMethodsPage() {
  const iterativeCards = landingCards.filter((card) =>
    ["/jacobi-iteration", "/gauss-seidel"].includes(card.path)
  );

  return (
    <div className="page-grid">
      <PageHero
        eyebrow="Iterative Methods"
        title="Iterative methods of solutions for linear systems"
        description="Iterative methods begin with an initial guess and improve it repeatedly. This section groups the Jacobi and Gauss-Seidal iteration methods so users can choose the technique they want before solving."
      />

      <section className="feature-grid">
        {iterativeCards.map((card) => (
          <article key={card.path} className="info-card solver-card">
            <span className="card-tag">{card.category}</span>
            <h2>{card.title}</h2>
            <p>{card.description}</p>
            <Link className="card-button" to={card.path}>
              Open Method
            </Link>
          </article>
        ))}
      </section>
    </div>
  );
}

function AppShell() {
  const [theme, setTheme] = useState(() => localStorage.getItem(STORAGE_THEME_KEY) || "light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_THEME_KEY, theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === "light" ? "dark" : "light"));
  }

  return (
    <Layout theme={theme} onToggleTheme={toggleTheme}>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/equation-solver" element={<EquationSolverPage />} />
        <Route
          path="/gauss-elimination"
          element={
            <MethodPage
              eyebrow="Direct Method"
              title="Gauss Elimination Method"
              description="Use Gauss elimination to convert the system into upper triangular form and solve it through back substitution."
              endpoint="/linear/gaussian-elimination"
            />
          }
        />
        <Route
          path="/gauss-jordan"
          element={
            <MethodPage
              eyebrow="Direct Method"
              title="Gauss Jordan Method"
              description="Apply full row reduction to obtain the solution directly from the reduced augmented matrix."
              endpoint="/linear/gauss-jordan"
            />
          }
        />
        <Route
          path="/factorization-method"
          element={
            <MethodPage
              eyebrow="Direct Method"
              title="Factorization Method"
              description="Solve the linear system through LU factorization by decomposing the matrix into lower and upper triangular matrices."
              endpoint="/linear/lu-decomposition"
            />
          }
        />
        <Route path="/iterative-methods" element={<IterativeMethodsPage />} />
        <Route
          path="/jacobi-iteration"
          element={
            <MethodPage
              eyebrow="Iterative Method"
              title="Jacobi's Iteration Method"
              description="Update all variables using the previous iteration values and monitor convergence across iterations."
              endpoint="/linear/jacobi"
              showIterationFields
            />
          }
        />
        <Route
          path="/gauss-seidel"
          element={
            <MethodPage
              eyebrow="Iterative Method"
              title="Gauss-Seidal Iteration Method"
              description="Use the latest available approximations during each iteration to improve convergence for suitable systems."
              endpoint="/linear/gauss-seidel"
              showIterationFields
            />
          }
        />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
