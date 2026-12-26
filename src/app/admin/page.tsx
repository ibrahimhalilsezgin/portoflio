import { currentAdmin } from "@/lib/session";
import "@fontsource/newsreader/400.css";
import "@fontsource/newsreader/400-italic.css";
import Panel from "./Panel";
import Login from "./Login";
import "./admin.css";
export default async function Page() {
  const email = await currentAdmin();
  return (
    <div className="studio">{email ? <Panel email={email} /> : <Login />}</div>
  );
}
