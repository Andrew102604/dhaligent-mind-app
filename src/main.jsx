import {createRoot} from "react-dom/client";
import App from "./App.jsx";
import "@fontsource/nunito/400.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "./styles.css";
import { registerSW } from "virtual:pwa-register";

registerSW({ immediate: true });
createRoot(document.getElementById("root")).render(<App/>);
