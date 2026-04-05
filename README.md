# Numerical Methods Website

Formal React + Flask website for solving polynomial equations and systems of linear equations.

## Stack

- Frontend: React with Vite and React Router
- Backend: Python Flask REST API
- Numerical libraries: NumPy and SymPy

## Live Deployment

- Frontend: https://equation-solver-api.vercel.app/
- Backend: https://equation-solver-api.onrender.com/

## Features

- Solve polynomial equations from coefficient input
- Solve equations from expression input such as:
  - `x^4+0x^3+0x^2+0x=5`
  - `a^6=8`
  - linear equations in one variable
- Solve systems of linear equations using:
  - Gauss-Jordan method
  - Gaussian elimination
  - Gauss-Seidel method
  - Jacobi method
  - LU decomposition

## Backend setup

```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
python -m pip install -r requirements.txt
python app.py
```

Backend URL: `http://localhost:5000`

## Frontend setup

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## Main API routes

- `POST /api/polynomial/coefficients`
- `POST /api/polynomial/equation`
- `POST /api/linear/gauss-jordan`
- `POST /api/linear/gaussian-elimination`
- `POST /api/linear/gauss-seidel`
- `POST /api/linear/jacobi`
- `POST /api/linear/lu-decomposition`

## Run in VS Code

Open `C:\Users\gumbe\OneDrive\Desktop\numericalmethod` in VS Code, then use:

- `Run and Debug -> Run Full Stack`
- `Run and Debug -> Run Flask Backend`
- `Run and Debug -> Run React Frontend`

The `.vscode` folder is already configured for this project.
