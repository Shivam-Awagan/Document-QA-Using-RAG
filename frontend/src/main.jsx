
import React from "react";
import ReactDOM from "react-dom/client";

// Import main application component
import App from "./App";

// Import global CSS
import "./index.css";

// Render React application inside the root element
ReactDOM.createRoot(
    document.getElementById("root")
).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
