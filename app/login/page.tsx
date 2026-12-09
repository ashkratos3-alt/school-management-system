import AuthPage from "../components/auth-page";
import LoginForm from "../components/login-form";

export default function LoginPage() {
  return (
    <AuthPage
      mode="login"
      kicker="WELCOME BACK"
      title="Good to see you."
      description="Sign in to continue to your student portal."
    >
      <LoginForm />
    </AuthPage>
  );
}
