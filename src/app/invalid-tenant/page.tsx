import Link from 'next/link';

export default function InvalidTenantPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="text-6xl mb-6">⚠️</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Invalid Subdomain
        </h1>
        <p className="text-gray-600 mb-8">
          The subdomain format is invalid. Subdomains must:
        </p>
        <ul className="text-left text-gray-600 mb-8 space-y-2">
          <li className="flex items-start gap-2">
            <span className="text-green-500">✓</span>
            Start and end with a letter or number
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500">✓</span>
            Only contain lowercase letters, numbers, and hyphens
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500">✓</span>
            Be between 3 and 63 characters long
          </li>
          <li className="flex items-start gap-2">
            <span className="text-red-500">✗</span>
            Not contain consecutive hyphens (--)
          </li>
        </ul>
        <Link
          href="/"
          className="inline-block py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
        >
          Go to Homepage
        </Link>
      </div>
    </div>
  );
}
