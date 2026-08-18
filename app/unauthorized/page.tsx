export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center p-8">
      <h1 className="text-3xl font-bold mb-2">Access Denied</h1>
      <p className="text-muted-foreground">
        This website is available only to approved ITI users. Contact an administrator if your ITI access should be updated.
      </p>
    </div>
  );
}
