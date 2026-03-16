import { Routes, Route } from "react-router-dom";
import { useContext } from "react";
import { AppContext } from "./context/AppContext";

import Navbar from './Components/Navbar'
import Footer from './Components/Footer'
import Sidebar from './Components/Sidebar'
import AfterLoginNavbar from './Components/AfterLoginNavbar'

import Home from './Pages/Home'
import Doctor from './Pages/Doctors'
import Login from './Pages/Login'
import Signup from "./Pages/Signup";
import About from './Pages/About'
import Contact from './Pages/Contact'
import MyProfile from './Pages/MyProfile'
import Appointment from './Pages/Appointment'

import UserHome from "./Pages/User/UserHome";
import UserAppointment from "./Pages/User/UserAppointment";
import UserHistory from "./Pages/User/UserHistory";
import UserProfile from "./Pages/User/UserProfile";

import NurseHome from "./Pages/Nurse/NurseHome";
import NurseAddVitals from "./Pages/Nurse/NurseAddVitals";
import NurseProfile from "./Pages/Nurse/NurseProfile";

import ReceptionistHome from "./Pages/Receptionist/ReceptionistHome";
import AddPatient from "./Pages/Receptionist/AddPatient";
import UpdateDetails from "./Pages/Receptionist/UpdateDetails";
import ReceptionistSearchPatient from "./Pages/Receptionist/ReceptionistSearchPatient";
import ReceptionistAddTest from "./Pages/Receptionist/ReceptionistAddTest";
import ReceptionistProfile from "./Pages/Receptionist/ReceptionistProfile";

import DoctorHome from "./Pages/Doctor/DoctorHome";
import DoctorProfile from "./Pages/Doctor/DoctorProfile";
import OldSessionList from "./Pages/Doctor/OldSessionList";

import LabTestList from "./Components/LabTestList";
import ReceptionistSearchAddPatient from "./Pages/Receptionist/ReceptionistSearchAddPatient";
import Rx from "./Components/Rx";

import { Toaster } from "react-hot-toast";
import Chart from "./Pages/Receptionist/Chart";
import Similarity from "./Pages/Receptionist/Similarity";
import ShowAppointment from "./Components/ShowAppointment";
import RXSimilarityPage from "./Components/RXSimilarityPage";
import DataSimilarity from "./Pages/Receptionist/DataSimilarity";
import DataSimilarityPage from "./Components/DataSimilarityPage";
import Rating from "./Pages/Receptionist/Rating";
import TestSimilarity from "./Pages/Receptionist/TestSimilarity";
import ShowTest from "./Pages/Receptionist/ShowTest";
import ShowTestAppointment from "./Components/ShowTestAppointment";
import TestSimilarityPage from "./Components/TestSimilarityPage";
import QuearyResult from "./Components/QuearyResult";
import AllQueryResult from "./Components/AllQueryResult";

const App = () => {
  const { aToken, role, loading } = useContext(AppContext);

  let menuItems = [];

  if (role === "Patient") {
    menuItems = [
      { path: "/user-dashboard", element: <UserHome /> },
      { path: "/all-appointments", element: <UserAppointment /> },
      { path: "/history", element: <UserHistory /> },
      { path: "/user-profile", element: <UserProfile /> },
    ];
  } else if (role === "Nurse") {
    menuItems = [
      { path: "/nurse_dashboard", element: <NurseHome /> },
      { path: "/add-vitals", element: <NurseAddVitals /> },
      { path: "/profile", element: <NurseProfile /> },
    ];
  } else if (role === "Doctor") {
    menuItems = [
      { path: "/dashboard", element: <DoctorHome /> },
      { path: "/session/list", element: <OldSessionList /> },
      { path: "/profile", element: <DoctorProfile /> },
      // { path: "/test", element: <LabTestList /> },
      { path: "/quearyresult", element: <QuearyResult/> },
      { path: "/allquearyresult", element: <AllQueryResult/> },
      { path: "/rx", element: <Rx /> },
    ];
  } else if (role === "Receptionist") {
    menuItems = [
      { path: "/receptionist-dashboard", element: <ReceptionistHome /> },
      { path: "/addnew", element: <ReceptionistSearchAddPatient /> },
      { path: "/add", element: <AddPatient /> },
      { path: "/show", element: <ShowAppointment/> },
      { path: "/showtestapp", element: <ShowTestAppointment/> },
      { path: "/update", element: <UpdateDetails /> },
      { path: "/search", element: <ReceptionistSearchPatient /> },
      { path: "/chart", element: <Chart/> },
      { path: "/rating", element: <Rating/> },
      { path: "/Similarity", element: <Similarity/> }, 
      { path: "/rx-similarity", element: <RXSimilarityPage/> },
      { path: "/Datasimilarity", element: <DataSimilarity/> },
      { path: "/Testsimilarity", element: <TestSimilarity/> },
      { path: "/FullDatasimilarity", element: <DataSimilarityPage/> },    
      { path: "/addtest", element: <ReceptionistAddTest /> },
      { path: "/showtest", element: <ShowTest/> },
      { path: "/test-similarity", element: <TestSimilarityPage/> },
      { path: "/receptionist-profile", element: <ReceptionistProfile /> },
    ];
  }

  if (loading) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <p className="text-gray-600 text-lg">Loading...</p>
      </div>
    );
  }
  return aToken ? (
    <div className="bg-[#F8F9FD] min-h-screen">
      <AfterLoginNavbar />

      <div className="flex items-start">
        <Sidebar />

        {/* MAIN ROUTE CONTENT */}
        <div id="route-container" className="flex-1 p-4 overflow-y-auto">
          <Routes>
            {menuItems.map((item, idx) => (
              <Route key={idx} path={item.path} element={item.element} />
            ))}
          </Routes>
        </div>
      </div>

      <Toaster position="top-right" reverseOrder={false} />
    </div>
  ) : (
    <div className="mx-4 sm:mx-[3%]">
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/doctors" element={<Doctor />} />
        <Route path="/doctors/:speciality" element={<Doctor />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/my-profile" element={<MyProfile />} />
        <Route path="/appointment/:docId" element={<Appointment />} />
      </Routes>

      <Footer />
      <Toaster position="top-right" reverseOrder={false} />
    </div>
  );
};

export default App;
