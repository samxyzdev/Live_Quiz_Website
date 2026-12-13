import type { EditorQuestion } from "@repo/zod";
import { pharmacyQuestions } from "./pharmacy-unit-1";

export type Question = EditorQuestion;
export type Diagram = Question["diagram"];

export interface Room {
  code: string;
  title: string;
  seconds: number;
  capacity: number;
  questions: Question[];
}

export interface Round {
  room: Room;
  name: string;
  answers: (number | null)[];
  // Keep the deadline across refreshes and visits to the standings.
  deadline?: number;
  selection?: number;
  preview?: boolean;
  host?: boolean;
}

export const starter: Question[] = pharmacyQuestions.map((question) => ({
  ...question,
  diagram: "custom",
}));

export const exampleRoom: Room = {
  code: "8F3K",
  title: "Python for Pharmacy · Unit 1",
  seconds: 30,
  capacity: 50,
  questions: starter,
};

// The demo starts at the first question and waits for a selection to start the timer.
export const exampleRound: Round = {
  ...freshRound(exampleRoom, "You"),
  preview: true,
};

export function freshRound(room: Room, name: string, host = false): Round {
  return { room, name, host, answers: [] };
}

export function addAnswer(
  round: Round,
  choice: number | null,
  now: number,
): Round {
  if (round.answers.length >= round.room.questions.length) return round;
  const expired = round.deadline !== undefined && now >= round.deadline;
  return {
    ...round,
    deadline: undefined,
    selection: undefined,
    preview: false,
    answers: [...round.answers, expired ? null : choice],
  };
}

const classmates = [
  "Aarav Sharma",
  "Diya Verma",
  "Rohan Mehta",
  "Ishita Sen",
  "Kunal Das",
  "Aanya Kapoor",
  "Arjun Gupta",
  "Meera Patel",
  "Kabir Shah",
  "Anaya Jain",
  "Dev Singh",
  "Nisha Rao",
  "Amir Khan",
  "Leela Roy",
  "Vivaan Joshi",
  "Maya Nair",
  "Arnav Reddy",
  "Aisha Ali",
  "Riya Mishra",
  "Aditya Bose",
  "Pooja Agarwal",
  "Veer Kumar",
  "Tara Sinha",
];

export function score(round: Round) {
  return round.answers.reduce<number>(
    (total, answer, index) =>
      total + Number(round.room.questions[index].correct === answer),
    0,
  );
}

// Simulated classmates use stable scores so that the same round always has the same ranks.
export function standings(round: Round) {
  const others = classmates
    .slice(0, round.room.capacity - 1)
    .map((name, index) => ({
      name,
      id: index + 1,
      points: Math.round(round.answers.length * (968 - 32 * index)),
    }));
  return [
    { name: round.name, id: 0, points: score(round) * 1000 },
    ...others,
  ].sort((a, b) => b.points - a.points || a.id - b.id);
}
