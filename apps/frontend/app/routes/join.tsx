import { JoinRoomByCodeSchema } from "@repo/zod";
import { Form, Link, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/join";
import { join as joinLive, message } from "~/live/api";
import { Header } from "~/components/header";
import { Scene } from "~/components/illustrations";
import { Icon } from "~/components/icons";
import { exampleRoom, freshRound } from "~/quiz/model";
import { findRoom, saveRound } from "~/quiz/storage";

export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  const sample = form.get("intent") === "demo";
  const join = JoinRoomByCodeSchema.safeParse({
    code: sample ? exampleRoom.code : form.get("code"),
    displayName: form.get("name") ?? undefined,
  });
  if (!join.success) return { error: join.error.issues[0].message };
  const room = findRoom(join.data.code);
  if (!room) {
    try {
      const { participant } = await joinLive(join.data);
      return redirect("/play/" + participant.roomId);
    } catch (error) {
      return { error: message(error) };
    }
  }
  saveRound(freshRound(room, join.data.displayName ?? "You"));
  return redirect("/lobby");
}

export default function Join({ actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  return (
    <>
      <title>Join a quiz · Live Quiz</title>
      <Header />
      <main className="center-page join-page">
        <Scene kind="join" />
        <h1>Join a live quiz</h1>
        <Form className="panel join-form" method="post">
          <label>
            Your name (optional)
            <input
              autoComplete="nickname"
              name="name"
              maxLength={28}
              placeholder="Enter your name"
            />
          </label>
          <label>
            Room code
            <input
              name="code"
              className="uppercase placeholder:normal-case"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={4}
              placeholder="Enter 4 characters"
              pattern="[A-Za-z0-9]{4}"
              required
            />
          </label>
          {actionData?.error && (
            <p className="error" role="alert">
              {actionData.error}
            </p>
          )}
          <button disabled={busy} className="primary w-full">
            Join quiz <Icon name="arrow" size={21} />
          </button>
          <button
            disabled={busy}
            name="intent"
            value="demo"
            formNoValidate
            className="text-link"
          >
            Try demo room 8F3K
          </button>
        </Form>
        <Link to="/create" className="secondary">
          <Icon name="plus" size={19} />
          Create a quiz
        </Link>
      </main>
    </>
  );
}
