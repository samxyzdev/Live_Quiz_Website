import { Form, Link, useNavigation } from "react-router";
import { Brand } from "~/components/brand";
import { Icon } from "~/components/icons";
import { Podium } from "~/components/podium";
import "~/styles/home.css";

const steps = [
  {
    icon: "edit",
    title: "Build your quiz",
    detail:
      "Write your questions or pick a saved quiz. Set the timer for each question.",
  },
  {
    icon: "players",
    title: "Bring everyone in",
    detail:
      "Show the QR code on your screen or share the four-character room code.",
  },
  {
    icon: "trophy",
    title: "Watch the scores",
    detail: "Start the quiz and see the leaderboard change as students answer.",
  },
] as const;

export default function Home() {
  const navigation = useNavigation();
  return (
    <div className="home">
      <title>Live Quiz · Live classroom quizzes</title>
      <meta
        name="description"
        content="Create a classroom quiz, let students join by QR code or room code, and follow the scores live. No sign-up required."
      />
      <header className="home-nav home-width">
        <Brand />
        <nav aria-label="Main">
          <a href="#how-it-works">How it works</a>
          <Form method="post" action="/join">
            <button
              name="intent"
              value="demo"
              disabled={navigation.state !== "idle"}
            >
              <svg
                aria-hidden="true"
                width="17"
                height="18"
                viewBox="0 0 18 18"
              >
                <path
                  fill="currentColor"
                  d="M4 3.4Q4 1.4 5.8 2.4L15 8Q16.6 9 15 10L5.8 15.6Q4 16.6 4 14.6Z"
                />
              </svg>
              Try demo
            </button>
          </Form>
        </nav>
      </header>

      <main>
        <section
          className="home-hero home-width"
          aria-labelledby="home-heading"
        >
          <div className="hero-copy">
            <h1 id="home-heading">
              Make learning
              <br />
              <span>
                a live game.
                <svg
                  aria-hidden="true"
                  viewBox="0 0 320 24"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M5 15C83 2 231-5 316 10Q321 13 315 17C213 7 98 12 8 24Q-1 24 5 15Z"
                    fill="#ffcb35"
                  />
                </svg>
              </span>
            </h1>
            <p>
              Host a quiz on the big screen. Students join on their phones and
              race up the live leaderboard.
            </p>
            <div className="hero-links">
              <Link className="home-button host-link" to="/create">
                <Icon name="plus" size={22} /> Create a quiz
              </Link>
              <Link className="home-button join-link" to="/join">
                Join a quiz <Icon name="arrow" size={22} />
              </Link>
            </div>
            <small>
              <Icon name="check" size={17} />
              No sign-up needed
            </small>
          </div>
          <Podium />
        </section>

        <section
          className="home-guide"
          id="how-it-works"
          aria-labelledby="guide-heading"
        >
          <div className="home-width">
            <h2 id="guide-heading">How it works</h2>
            <ol>
              {steps.map(({ icon, title, detail }) => (
                <li key={icon}>
                  <div className="step-icon">
                    <Icon name={icon} size={32} />
                  </div>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </li>
              ))}
            </ol>
            <Link to="/create" className="home-button host-link">
              Create a quiz <Icon name="arrow" size={22} />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
