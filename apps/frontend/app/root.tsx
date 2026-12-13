import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  Link,
} from "react-router";
import type { Route } from "./+types/root";
import { FeedbackProvider } from "./components/feedback";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/quiz.svg", type: "image/svg+xml" },
  {
    rel: "preload",
    as: "font",
    href: "/fonts/GeistVF.woff",
    type: "font/woff",
    crossOrigin: "anonymous",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#ffffff" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export function HydrateFallback() {
  return (
    <main className="center-page">
      <span className="loading" role="status">
        Loading quiz…
      </span>
    </main>
  );
}

export default function App() {
  return (
    <FeedbackProvider>
      <Outlet />
    </FeedbackProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="center-page">
      <title>Live Quiz</title>
      <h1>{missing ? "Page not found" : "Couldn’t open the quiz"}</h1>
      <p>
        {missing
          ? "Check the link or enter a room code."
          : "Check that browser storage is enabled, then try again."}
      </p>
      <Link className="primary" to="/join">
        Join a quiz
      </Link>
    </main>
  );
}
