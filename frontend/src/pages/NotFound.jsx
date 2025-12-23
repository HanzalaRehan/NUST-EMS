import { Link } from "react-router-dom";
import { HomeIcon } from "@heroicons/react/24/outline";
import { Button } from "../components/common";

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center">
        <h1 className="text-9xl font-bold text-blue-600">404</h1>
        <h2 className="mt-4 text-2xl font-semibold text-gray-900">
          Page not found
        </h2>
        <p className="mt-2 text-gray-600">
          Sorry, we couldn't find the page you're looking for.
        </p>
        <Link to="/" className="mt-6 inline-block">
          <Button>
            <HomeIcon className="h-5 w-5 mr-2" />
            Go back home
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
