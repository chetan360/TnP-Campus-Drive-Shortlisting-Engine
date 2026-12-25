import React from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  redirect,
  RouterProvider,
  useLoaderData,
  useLocation,
  ScrollRestoration,
} from "react-router-dom";
import Navbar from "./components/Navbar";
import Flash from "./components/Flash";
import Footer from "./components/Footer";
import DriveForm from "./pages/DriveForm";
import DriveShortlist from "./pages/DriveShortlist";
import Dashboard from "./pages/Dashboard";
import ErrorPage from "./pages/ErrorPage";
import Signup from "./pages/Signup";
import Results from "./pages/Results";
import Shortlist from "./pages/Shortlist";
import DriveCatalog from "./pages/DriveCatalog";
import Home from "./pages/Home";
import Application from "./pages/Application";
import Login from "./pages/Login";
import { apiFetch } from "./api";
import InterviewExperiences from "./pages/InterviewExperiences";
import InterviewExperienceForm from "./pages/InterviewExperienceForm";
import InterviewExperienceDetail from "./pages/InterviewExperienceDetail";
import ZeroTwoChat from "./components/ZeroTwoChat";
import Readiness from "./pages/Readiness";
import { syncMotionPreference } from "./motion";
import WorkspaceLayout from "./components/WorkspaceLayout";
import ManageStudents from "./components/ManageStudents";
import AdminFeedback from "./components/AdminFeedback";
import ManageCoordinators from "./components/ManageCoordinators";
import ChangePassword from "./pages/ChangePassword";

syncMotionPreference();
window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", syncMotionPreference);

const routes = [
  ["/", Home],
  ["/auth/login", Login],
  ["/auth/signup", Signup],
  ["/auth/change-password", ChangePassword],
  ["/admin/dashboard", Dashboard],
  ["/admin/drives", Dashboard],
  ["/admin/manage-students", ManageStudents],
  ["/admin/feedback", AdminFeedback],
  ["/admin/coordinators", ManageCoordinators],
  ["/drives", DriveCatalog],
  ["/drives/new", DriveForm],
  ["/drives/results", Results],
  ["/readiness", Readiness],
  ["/drives/:id/edit", DriveForm],
  ["/drives/:id/apply", Application],
  ["/drives/:id/shortlist", DriveShortlist],
  ["/shortlist", Shortlist],
  ["/experiences", InterviewExperiences],
  ["/experiences/new", InterviewExperienceForm],
  ["/experiences/:id", InterviewExperienceDetail],
  ["*", ErrorPage],
];

async function loadPage({ request }) {
  const requestUrl = new URL(request.url);
  const response = await apiFetch(
    `${requestUrl.pathname}${requestUrl.search}`,
    {
    signal: request.signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
    },
  );
  if (response.status === 401) {
    throw redirect("/auth/login");
  }
  if (response.status === 403) {
    return { page: "ErrorPage", data: { message: "You do not have access to this page." }, messages: {}, currentUser: null };
  }
  const page = await response.json();
  if (response.redirected && response.url !== request.url) {
    const url = new URL(response.url);
    throw redirect(url.pathname + url.search);
  }
  if (requestUrl.pathname === "/" && page.currentUser) throw redirect(["tpo", "coordinator"].includes(page.currentUser.role) ? "/admin/dashboard" : "/drives");
  return page;
}

function validate(event) {
  const form = event.target;
  if (!form.matches("form.needs-validation")) return;
  form.classList.add("was-validated");
  if (!form.checkValidity()) {
    event.preventDefault();
    form.reportValidity();
  }
}

function Layout({ component }) {
  const { page, data, messages, currentUser } = useLoaderData();
  const location = useLocation();
  const Page = page === "ErrorPage" ? ErrorPage : component;
  const isAuth = Page === Login || Page === Signup;
  if (currentUser && !isAuth) return <WorkspaceLayout currentUser={currentUser}>
    <main id="main-content" className="workspace-content cf-interior-main" onSubmit={validate}>
      <Flash messages={messages} />
      <Page {...data} currentUser={currentUser} />
    </main>
    <ScrollRestoration />
  </WorkspaceLayout>;
  return (
    <React.Fragment key={location.pathname}>
      <Navbar currentUser={currentUser} isHome={Page === Home} />
      <main id="main-content" className={`grow flex flex-col ${Page === Home ? "cf-home-main" : isAuth ? "cf-auth-main" : "cf-interior-main"}`} onSubmit={validate}>
        <div className={`${Page === Home || isAuth ? "cf-home-container" : "page-container my-auto"} grow flex flex-col`}>
          <Flash messages={messages} />
          <Page {...data} currentUser={currentUser} />
        </div>
      </main>
      <Footer />
      {Page === Home && <ZeroTwoChat />}
      <ScrollRestoration />
    </React.Fragment>
  );
}

const definitions = routes.map(([path, component]) => ({
  path,
  id: path,
  loader: loadPage,
  element: <Layout component={component} />,
}));
const router = createBrowserRouter(definitions);
createRoot(document.getElementById("root")).render(
  <RouterProvider router={router} />,
);
