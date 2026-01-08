import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="text-8xl font-bold text-gray-200 mb-4">404</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Workspace Not Found
        </h1>
        <p className="text-gray-600 mb-8">
          The workspace you&apos;re looking for doesn&apos;t exist or may have been removed.
        </p>
        <div className="space-y-4">
          <Link
            href="/"
            className="block w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
          >
            Go to Homepage
          </Link>
          <Link
            href="/signup"
            className="block w-full py-3 px-4 border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium rounded-lg transition-colors"
          >
            Create a Workspace
          </Link>
        </div>
      </div>
    </div>
  );
}
