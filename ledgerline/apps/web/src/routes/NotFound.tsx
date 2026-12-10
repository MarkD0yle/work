import { useParams } from 'react-router';

/** Any path that is not a domain. Every rail domain has its own route. */
export function NotFound() {
  const { domain } = useParams();
  return (
    <div className="p-6">
      <h1 className="text-lg font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">
        There is no “{domain}” area. Choose a domain from the navigation.
      </p>
    </div>
  );
}
