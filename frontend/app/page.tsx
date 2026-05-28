import { redirect } from "next/navigation";

// Root URL just bounces to /login. The login page will further redirect
// to /dashboard if a valid token is found in localStorage.
export default function Home() {
  redirect("/login");
}
