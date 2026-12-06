import { getServerSession } from "next-auth";
import { authOptions } from "../lib/auth";
import LandingView from "./LandingView";

export default async function RootPage() {
  const session = await getServerSession(authOptions);
  const isLoggedIn = !!session?.user;

  return (
    <main className="min-h-screen bg-[#0B0E14] text-slate-100 overflow-x-hidden">
      <LandingView isLoggedIn={isLoggedIn} />
    </main>
  );
}
