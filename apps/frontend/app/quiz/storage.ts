import { exampleRoom, exampleRound, type Room, type Round } from "./model";

const roundKey = "live-quiz:round:v1";
const roomKey = (code: string) => "live-quiz:room:" + code;

// Room definitions are shared by local tabs. Each player keeps a separate attempt.
export function findRoom(code: string): Room | null {
  if (code === exampleRoom.code) return exampleRoom;
  const data = localStorage.getItem(roomKey(code));
  return data ? JSON.parse(data) : null;
}

export function generateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code: string;
  do {
    code = Array.from(
      crypto.getRandomValues(new Uint8Array(4)),
      (byte) => alphabet[byte % alphabet.length],
    ).join("");
  } while (findRoom(code));
  return code;
}

export function saveRoom(room: Room) {
  localStorage.setItem(roomKey(room.code), JSON.stringify(room));
}

export function getRound(): Round {
  const raw = sessionStorage.getItem(roundKey);
  if (!raw) return exampleRound;
  const round: Round = JSON.parse(raw);
  // A previous demo's answers belong to its own question set.
  if (
    round.room.code === exampleRoom.code &&
    round.room.title !== exampleRoom.title
  ) {
    return exampleRound;
  }
  return round;
}

export function saveRound(round: Round) {
  sessionStorage.setItem(roundKey, JSON.stringify(round));
}

export function beginQuestion(round: Round) {
  const started = {
    ...round,
    deadline: Date.now() + round.room.seconds * 1000,
  };
  saveRound(started);
  return started;
}
