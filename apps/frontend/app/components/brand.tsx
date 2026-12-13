import { Link } from "react-router";
import { QuizLogo } from "./icons";

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Live Quiz home">
      <QuizLogo />
      <span>Live Quiz</span>
    </Link>
  );
}
