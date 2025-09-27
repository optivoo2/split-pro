import { useRouter } from 'next/router';
import { Button } from '~/components/ui/button';

export default function TestLogin() {
  const router = useRouter();

  const handleTestLogin = async () => {
    // Set session cookie manually
    document.cookie = "next-auth.session-token=c582b41ca91d90fe08564fe4e7fd84d3064f4967c89d3e1a1cb927e48fda6e63; path=/; max-age=2592000";
    
    // Redirect to main app
    setTimeout(() => {
      window.location.href = '/balances';
    }, 500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">PIXME Test Login</h1>
        <p className="mb-6">Click below to login as André de Souza (adesouza0021@gmail.com)</p>
        <Button onClick={handleTestLogin}>
          🚀 Login for Testing
        </Button>
      </div>
    </div>
  );
}
