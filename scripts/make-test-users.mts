// Signs up seven made-up people, all with one password that you type here.
// Run: npm run test-users
// The password goes only to Supabase. It is not shown, saved or logged.
// Everyone starts as a requester. Their roles are set afterwards.
import { emitKeypressEvents } from "node:readline";

const people = [
  ["Requester A", "requester.a", "Finance"],
  ["Requester B", "requester.b", "Operations"],
  ["Supervisor A", "supervisor.a", "Finance"],
  ["Supervisor B", "supervisor.b", "Operations"],
  ["FO Supervisor A", "fo.supervisor", "Fiber Optics"],
  ["Engineer A", "engineer.a", "Fiber Optics"],
  ["Engineer B", "engineer.b", "Fiber Optics"],
].map(([name, mailbox, department]) => ({ name, email: `${mailbox}@example.com`, department }));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

function stop(message: string): never {
  console.log(message);
  process.exit(1);
}

/** Asks a question and shows a star for each letter typed. */
function askHidden(question: string): Promise<string> {
  const { stdin, stdout } = process;
  stdout.write(question);
  emitKeypressEvents(stdin);
  stdin.setRawMode(true);
  stdin.resume();
  return new Promise((resolve) => {
    let typed = "";
    const onKey = (text: string | undefined, pressed: { name?: string; ctrl?: boolean }) => {
      if (pressed.ctrl && pressed.name === "c") {
        stdin.setRawMode(false);
        stop("\nStopped. No accounts were created.");
      }
      if (pressed.name === "return" || pressed.name === "enter") {
        stdin.off("keypress", onKey);
        stdin.setRawMode(false);
        stdin.pause();
        stdout.write("\n");
        return resolve(typed);
      }
      if (pressed.name === "backspace") {
        if (typed) stdout.write("\b \b");
        typed = typed.slice(0, -1);
      } else if (text && !pressed.ctrl && text >= " ") {
        typed += text;
        stdout.write("*".repeat(text.length));
      }
    };
    stdin.on("keypress", onKey);
  });
}

async function signUp(person: (typeof people)[number], password: string): Promise<string> {
  const { name, email, department } = person;
  const response = await fetch(`${url}/auth/v1/signup`, {
    method: "POST",
    headers: { apikey: key, "content-type": "application/json" },
    body: JSON.stringify({ email, password, data: { name, department } }),
  });
  const result = await response.json();
  if (response.ok) return result.access_token ? "created" : 'created, but "Confirm email" is still on in Supabase, so they cannot sign in';
  if (result.error_code === "user_already_exists") return "already has an account, password not changed";
  return `NOT created: ${result.msg ?? response.status}`;
}

if (!url || !key) stop("The Supabase settings are missing from .env.local.");
if (!process.stdin.isTTY) stop("Run this in a terminal, so you can type the password.");

console.log(`This signs up ${people.length} made-up people. Choose one password for all of them.\nUse at least 8 characters, and not a password you use anywhere else.\n`);
const password = await askHidden("Password: ");
if (password.length < 8) stop("That is shorter than 8 characters. No accounts were created.");
if ((await askHidden("Repeat password: ")) !== password) stop("The two passwords are not the same. No accounts were created.");

console.log("");
for (const person of people) console.log(`${person.email}: ${await signUp(person, password)}`);
