import { Form, useNavigation } from "react-router";
import { Icon } from "./icons";

export function StartButton({
  children,
  restart = false,
}: {
  children: React.ReactNode;
  restart?: boolean;
}) {
  const busy = useNavigation().state !== "idle";
  return (
    <Form
      action="/lobby"
      method="post"
      replace
      className={restart ? "replay-form" : "action-form"}
    >
      <button
        className={restart ? "secondary w-full" : "primary w-full"}
        disabled={busy}
        name="intent"
        value={restart ? "restart" : "continue"}
      >
        {children}
        <Icon name={restart ? "refresh" : "arrow"} size={21} />
      </button>
    </Form>
  );
}
