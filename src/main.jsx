// Application entry point: mounts React and connects Redux, the router and the global styles.
import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";   // Bootstrap base styles used by Reactstrap components
import "./styles.css";                           // Project styles (sidebar, cards, forms...)
import { store } from "./redux/store";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* Provider gives every component access to the Redux store; BrowserRouter enables routing */}
    <Provider store={store}><BrowserRouter><App /></BrowserRouter></Provider>
  </React.StrictMode>
);
