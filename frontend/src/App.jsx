import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Front from "./pages/Front";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ResPass from "./pages/ResPass";
import Home from "./pages/Home";
import Adminhome from "./pages/Adminhome";
import Admindashboard from "./pages/Admindashboard";
import SubmitReport from "./pages/SubmitReport";
import Contact from "./pages/Contact";
import Profile from "./pages/Profile";
import "leaflet/dist/leaflet.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.Default.css";
import "../src/styles/main.css";
import Dashboard from "./pages/Dashboard";
import AdminReport from "./pages/AdminReport";
import AdminUsers from "./pages/AdminUsers";
// import AdminProfile from "./pages/AdminProfile";

function App() {
  return (
    <Router>
      <Routes>
          <Route path="/" element={<Front />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
            <Route path="/ResPass" element={<ResPass />} /> 
         <Route path="/home" element={<Home />} />
           <Route path="/dashboard" element={<Dashboard />} />
         <Route path="/submit-report" element={<SubmitReport />} /> 
          <Route path="/Contact" element={<Contact />} /> 
          <Route path="/Profile" element={<Profile />} /> 

         <Route path="/Adminhome" element={<Adminhome />} />
    <Route path="/Admindashboard" element={<Admindashboard />} />
    <Route path="/AdminReport" element={<AdminReport />} />
        <Route path="/AdminUsers" element={<AdminUsers />} />
           {/* <Route path="/AdminProfile" element={<AdminProfile />} /> */}
      </Routes>
    </Router>
  );
}

export default App;
