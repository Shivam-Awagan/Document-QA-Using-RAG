
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Import Login page
import Login from "./pages/Login";

// Import Signup page
import Signup from "./pages/Signup";

// Import existing Chat Dashboard
import ChatDashboard from "./pages/ChatDashboard";

function App() {

    return (
        <BrowserRouter>

            <Routes>

                {/* Default route redirects to login */}
                <Route
                    path="/"
                    element={<Navigate to="/login" replace />}
                />

                {/* Login page */}
                <Route
                    path="/login"
                    element={<Login />}
                />

                {/* Signup page */}
                <Route
                    path="/signup"
                    element={<Signup />}
                />

                {/* Existing Chat Dashboard */}
                <Route
                    path="/dashboard"
                    element={<ChatDashboard />}
                />

                {/* Unknown routes redirect to login */}
                <Route
                    path="*"
                    element={<Navigate to="/login" replace />}
                />

            </Routes>

        </BrowserRouter>
    );
}

export default App;
