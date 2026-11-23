import Link from "next/link";
import { SITE_NAME } from "@/lib/seo/siteMeta";

export default function NotFound() {
  return (
    <main className="not-found">
      <h1 className="not-found__title">No such page</h1>
      <p>
        That address isn’t a page in {SITE_NAME}. If you followed a link to a term, it may have been renamed.
      </p>
      <p>
        <Link href="/">Go to the map and search for it →</Link>
      </p>
    </main>
  );
}
