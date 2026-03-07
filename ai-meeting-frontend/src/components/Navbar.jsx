import { Link } from "react-router-dom";

const Navbar = () => {
  return (
    <div className="bg-blue-600 text-white p-4 flex justify-between">
      <h1 className="font-bold text-lg">AI Meeting App</h1>

      <div className="space-x-4">
        <Link to="/">Dashboard</Link>
        <Link to="/create">Create</Link>
        <Link to="/meetings">Meetings</Link>
      </div>
    </div>
  );
};

export default Navbar;