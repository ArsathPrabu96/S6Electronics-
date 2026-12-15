import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Seo } from "@/components/seo/Seo";

export default function NotFoundPage() {
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-16 text-center">
      <Seo title="Page not found" noindex />
      <div>
        <p className="font-mono text-sm text-accent">Error 404: open circuit</p>
        <h1 className="mt-3 text-4xl font-semibold">This page isn't connected to anything</h1>
        <p className="mx-auto mt-3 max-w-md text-muted">The link may be old or mistyped. Search the catalogue or head back to the homepage.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild>
            <Link to="/">Go to homepage</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/shop">Shop all products</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
