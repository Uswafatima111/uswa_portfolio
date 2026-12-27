import type { Project, ProjectSlug } from "@/types/content";

/*
 * Every statement here comes from the public repositories or Uswa's resume.
 * Please keep it that way: no numbers without a source.
 */
export const projects: Project[] = [
  {
    slug: "pulmolens",
    title: "PulmoLens",
    subtitle: "Chest X-ray analysis",
    summary: "A research prototype that reads a chest X-ray for 14 conditions and shows where the model was looking.",
    context: "Independent research prototype",
    role: "Model, API and interface",
    overview:
      "PulmoLens is an experimental medical imaging application. A DenseNet121 model, fine-tuned on NIH ChestX-ray14, scores an X-ray against 14 thoracic conditions, and a Grad-CAM overlay shows which regions drove the highest score.",
    problem:
      "One chest X-ray can show several conditions at once, so a single yes-or-no answer is not enough. A bare score is not enough either: without a view of what the model attended to, there is no way to question it.",
    solution:
      "I treated the task as multi-label classification, served the trained model behind an API, and built a web workspace where an uploaded image returns its scores and a visual explanation together.",
    stack: [
      { name: "Next.js", role: "Runs the workspace: image upload, API status, the four leading scores and the Grad-CAM overlay.", nodes: ["interface"] },
      { name: "TypeScript", role: "Types the interface, including how the 14 prediction scores are ordered and displayed.", nodes: ["interface"] },
      { name: "FastAPI", role: "Exposes prediction, explanation, metadata and health endpoints, and validates uploads before they reach the model.", nodes: ["api"] },
      { name: "Python", role: "Holds the training, inference and API code together in one language.", nodes: ["api", "prepare", "model", "explain"] },
      { name: "PyTorch", role: "Fine-tunes the network, loads the exported weights strictly, and runs inference on CPU or GPU.", nodes: ["model", "explain"] },
      { name: "DenseNet121", role: "The convolutional backbone, started from ImageNet weights and given a 14-output classifier.", nodes: ["model"] },
      { name: "Grad-CAM", role: "Reads gradients from the last dense block to map which regions influenced the top-scoring output.", nodes: ["explain"] },
    ],
    architecture: [
      { id: "interface", label: "Workspace", detail: "Upload a PNG or JPEG, up to 10 MB" },
      { id: "api", label: "FastAPI service", detail: "/predict, /explain, /metadata, /health" },
      { id: "prepare", label: "Preparation", detail: "Greyscale, three channels, 224 px, ImageNet normalisation" },
      { id: "model", label: "DenseNet121", detail: "14 sigmoid outputs, one per condition" },
      { id: "explain", label: "Grad-CAM", detail: "Heatmap for the highest-scoring output" },
    ],
    features: [
      { title: "Fourteen scores, not one verdict", body: "The model returns an independent score for every condition. The interface leads with the top four." },
      { title: "A visible explanation", body: "Each analysis comes with a Grad-CAM overlay for the highest-scoring output." },
      { title: "A model that describes itself", body: "The exported file carries its own label order, image size and normalisation. Inference checks them before loading the weights." },
    ],
    figures: [
      { src: "/images/pulmolens-result.webp", width: 1232, height: 556, full: true, alt: "PulmoLens result screen with a chest X-ray on the left and the same X-ray with a Grad-CAM overlay on the right, brightest over the lower centre of the chest.", caption: "A result in the app: the source image beside the Grad-CAM for the hernia label. The app shows this overlay in colour. Here it is redrawn in greyscale, and brighter areas had more influence on the score." },
      { src: "/images/pulmolens-xray.webp", width: 640, height: 639, alt: "Frontal chest X-ray in greyscale, with a pacemaker visible in the upper chest.", caption: "Input. A cardiomegaly example from the public NIH ChestX-ray14 dataset." },
      { src: "/images/pulmolens-gradcam.webp", width: 640, height: 640, alt: "Heatmap with one bright region over the centre of the chest, around the heart.", caption: "Grad-CAM for the same image. Brighter areas had more influence on the cardiomegaly score. Shown here in greyscale." },
      { src: "/images/pulmolens-home.webp", width: 1440, height: 900, alt: "PulmoLens landing screen with the headline A clearer view of chest imaging.", caption: "The landing screen, reproduced in greyscale." },
      { src: "/images/pulmolens-workspace.webp", width: 1440, height: 900, alt: "PulmoLens analysis workspace with an upload area for a chest X-ray.", caption: "The analysis workspace, ready for an image." },
    ],
    challenges: [
      { title: "Keeping the evaluation honest", body: "The official split has no validation set. I held the 25,596 test images back from training and built validation from the remaining 86,524 by patient, so no patient appears on both sides." },
      { title: "Explaining without over-claiming", body: "Grad-CAM shows influence, not disease. The interface and documentation say so wherever the overlay appears." },
    ],
    implementation: [
      "Fine-tuned DenseNet121 in PyTorch on a dataset of 112,120 images.",
      "Matched inference to training exactly: greyscale, repeated to three channels, resized to 224 pixels, normalised with ImageNet statistics.",
      "Covered model loading, output shape, invalid images, API endpoints and Grad-CAM with automated checks on synthetic images.",
    ],
    outcomes: [
      "83.47% macro AUROC on validation for the selected model.",
      "A working path from upload to scores and explanation, through FastAPI and Next.js.",
      "PulmoLens is not clinically validated and is not a diagnostic tool.",
    ],
    measures: {
      title: "How well it separates each condition",
      note: "AUROC per condition, with the recorded confidence interval. 0.5 is chance and 1.0 is perfect. Values are from the epoch 3 evaluation published in the repository, a separate run from the 83.47% validation figure.",
      rows: [
        { label: "Hernia", value: 0.936, low: 0.894, high: 0.965 },
        { label: "Emphysema", value: 0.915, low: 0.903, high: 0.926 },
        { label: "Cardiomegaly", value: 0.881, low: 0.863, high: 0.897 },
        { label: "Pneumothorax", value: 0.852, low: 0.836, high: 0.867 },
        { label: "Edema", value: 0.843, low: 0.827, high: 0.86 },
        { label: "Effusion", value: 0.824, low: 0.814, high: 0.834 },
        { label: "Fibrosis", value: 0.816, low: 0.795, high: 0.838 },
        { label: "Mass", value: 0.814, low: 0.796, high: 0.832 },
        { label: "Pleural thickening", value: 0.767, low: 0.747, high: 0.785 },
        { label: "Atelectasis", value: 0.767, low: 0.754, high: 0.778 },
        { label: "Nodule", value: 0.749, low: 0.728, high: 0.769 },
        { label: "Consolidation", value: 0.744, low: 0.729, high: 0.76 },
        { label: "Pneumonia", value: 0.714, low: 0.692, high: 0.735 },
        { label: "Infiltration", value: 0.687, low: 0.676, high: 0.696 },
      ],
    },
    repository: "https://github.com/Uswafatima111/PulmoLense",
    // The root of this address answers 404. The interactive page is at /docs.
    demo: "https://pulmolense-api.vercel.app/docs",
    demoLabel: "Live API",
  },
  {
    slug: "maris",
    title: "MARIS",
    subtitle: "Oil spill movement and source estimation",
    summary: "A team system that finds an oil spill in satellite radar, then traces it back towards where it began.",
    context: "Team Latte Logic, Smart India Hackathon 2026",
    role: "Trajectory simulation and source estimation",
    overview:
      "MARIS, the Marine Intelligence and Surveillance System, takes a Sentinel-1 radar image and goes from detection to attribution. It finds a spill, models its drift, estimates a likely origin, and ranks the vessels that were nearby.",
    problem:
      "Seeing a spill from space is only half the work. By the time it is visible, wind and current have already moved it, so the harder question is where it came from.",
    solution:
      "The team split the problem into modules that hand results to each other. I contributed to Module 04, which simulates how the oil travels and works backwards to a potential source.",
    stack: [
      { name: "Python", role: "The common language of every module, from radar processing to vessel ranking.", nodes: ["detect", "environment", "trace", "attribute"] },
      { name: "OpenDrift", role: "The trajectory modelling framework I worked with to simulate how the spill moves.", nodes: ["trace"] },
      { name: "OpenOil", role: "OpenDrift's oil module, used to represent oil rather than a generic drifting particle.", nodes: ["trace"] },
      { name: "NumPy", role: "Numerical work on positions, wind and current values.", nodes: ["trace", "environment"] },
      { name: "Xarray", role: "Handles gridded environmental data by time, latitude and longitude.", nodes: ["environment", "trace"] },
      { name: "GeoPandas", role: "Geospatial processing of trajectory points and regions.", nodes: ["trace"] },
      { name: "Shapely", role: "Geometry operations on spill and origin areas.", nodes: ["trace"] },
      { name: "Folium", role: "Draws simulated trajectories on a map for inspection.", nodes: ["trace"] },
      { name: "PyTorch", role: "Runs the team's detection model on radar image chips.", nodes: ["detect"] },
      { name: "Flask", role: "Serves the integrated pipeline as an API that returns one JSON result.", nodes: ["dashboard"] },
    ],
    architecture: [
      { id: "detect", label: "Detect", detail: "Classify a Sentinel-1 radar chip and localise the spill" },
      { id: "environment", label: "Environment", detail: "Wind from ERA5, ocean current from CMEMS" },
      { id: "trace", label: "Trace", detail: "Project the drift forward, then back to an origin zone" },
      { id: "attribute", label: "Attribute", detail: "Score vessels on distance, timing, trajectory and continuity" },
      { id: "dashboard", label: "Dashboard", detail: "Map the spill, the path and the vessel tracks" },
    ],
    architectureNote: "The Trace stage is where I worked. The public repository currently runs an interim physics-based version of it.",
    features: [
      { title: "Detection to attribution", body: "One radar image, a coordinate and a time go in. A drift path, an origin zone and a ranked list of vessels come out." },
      { title: "Backward tracing", body: "The drift model runs in both directions: where the oil is heading, and where it probably started." },
      { title: "Triage, not accusation", body: "Vessel scores express correlation, to help decide what deserves investigation. They are not proof of responsibility." },
    ],
    figures: [
      { src: "/images/maris-home.webp", width: 1440, height: 900, alt: "MARIS landing screen reading Detect. Trace. Protect. beside a radar sweep.", caption: "The MARIS interface, reproduced in greyscale." },
      { src: "/images/maris-investigation.webp", width: 798, height: 499, alt: "MARIS incident analysis section titled Maritime Investigation, below a line drawing of a cargo ship.", caption: "The start of an incident analysis: spill detection, drift and probable source." },
    ],
    challenges: [
      { title: "Working backwards", body: "A forward simulation has one start and one path. A backward one has to express uncertainty, so the result is an origin zone and a time window, not a single point." },
      { title: "One contract between modules", body: "Each module was built by a different person. Agreed input and output formats let the pipeline connect, and let a stage be replaced without touching the others." },
    ],
    implementation: [
      "Combined two modelling frameworks, OpenDrift and OpenOil, for trajectory simulation.",
      "Used five supporting Python libraries for numerical analysis, geospatial processing and visualisation.",
      "Passed the estimated origin and time window on to the vessel attribution stage.",
    ],
    outcomes: [
      "An integrated pipeline from radar image to ranked vessels.",
      "Vessel attribution currently runs on synthetic ship-tracking data, as the repository states.",
    ],
    repository: "https://github.com/Nezza983/maris",
    demo: "https://maris-rho.vercel.app",
  },
  {
    slug: "amma",
    title: "AMMA",
    subtitle: "Maternal health support",
    summary: "A maternal care app that connects expectant mothers with the community health workers who look after them.",
    context: "Team project, in development",
    role: "Backend, risk engine and knowledge retrieval",
    overview:
      "AMMA is a Flutter application for pregnancy monitoring. Patients see their appointments, reminders and records. ASHA community health workers follow the mothers assigned to them, record visits and respond to requests for help.",
    problem:
      "Care during pregnancy depends on small, regular observations reaching the right person. When records, reminders and warning signs live in different places, something urgent can look routine.",
    solution:
      "I built the backend that ties these together: identity and access rules, health records, a rule-based risk engine, a sourced knowledge assistant, and workflows for appointments, reminders, emergencies and referrals.",
    stack: [
      { name: "Flutter", role: "One codebase for the patient and health-worker sides of the app.", nodes: ["app"] },
      { name: "Dart", role: "The language of the app and its services, including the risk engine and the retriever.", nodes: ["app", "services", "risk", "knowledge"] },
      { name: "Firebase", role: "Handles sign-in and connects the app to its data.", nodes: ["services", "data"] },
      { name: "Cloud Firestore", role: "Stores mothers, records, appointments, reminders, alerts and referrals behind role-based security rules.", nodes: ["data"] },
      { name: "Knowledge retrieval", role: "Finds passages in a curated maternal-health corpus and returns them with their sources. No language model writes the answer.", nodes: ["knowledge"] },
    ],
    architecture: [
      { id: "app", label: "App", detail: "Patient view and ASHA worker view" },
      { id: "services", label: "Services", detail: "Records, appointments, reminders, emergencies, referrals" },
      { id: "risk", label: "Risk engine", detail: "Deterministic rules over vitals and symptoms" },
      { id: "knowledge", label: "Knowledge", detail: "Sourced retrieval, with emergencies routed first" },
      { id: "data", label: "Firestore", detail: "Role-based access, denied by default" },
    ],
    features: [
      { title: "Risk that explains itself", body: "Every assessment lists the rules it matched, a recommendation and the version of the rules that produced it." },
      { title: "Answers with sources", body: "The assistant only returns passages it can cite. Urgent questions are sent to emergency guidance before anything else is considered." },
      { title: "Care that is assigned", body: "A health worker can only reach the mothers in their care, and access moves when an assignment changes." },
    ],
    figures: [
      { src: "/images/amma-mother.webp", width: 241, height: 449, alt: "AMMA mother profile showing 28 weeks, low risk, blood pressure, weight and haemoglobin, with links to a health check, the next antenatal visit and emergency help.", caption: "A mother's profile, with her risk level and latest vitals. The people shown are sample data." },
      { src: "/images/amma-worker.webp", width: 263, height: 446, alt: "AMMA health worker dashboard with counts of mothers by risk level, a register button and a list of mothers who need attention today.", caption: "The ASHA worker's dashboard, which puts the mothers who need attention first. The interface was built by teammates." },
    ],
    challenges: [
      { title: "Safety over cleverness", body: "The team agreed that clinical risk must never come from a language model. The engine is deterministic, and missing or implausible readings are reported instead of being scored." },
      { title: "Privacy in the rules, not the screens", body: "Access is enforced in Firestore's security rules, so a mistake in the interface cannot expose someone else's record." },
    ],
    implementation: [
      "Separated a patient's sign-in from the mother's health profile, so a health worker can register someone who has no account yet.",
      "Gave emergencies, referrals and appointments explicit states, and allowed only valid moves between them.",
      "Tested the security rules against the Firestore emulator, and the services and risk engine with unit tests.",
    ],
    outcomes: [
      "32 security-rule tests passing in the Firestore emulator, as recorded in the project's audit notes.",
      "Backend workflows in place for records, appointments, reminders, emergencies and referrals.",
      "Presented in a co-authored paper in the International Journal of Engineering, Science, Technology and Management, 2026.",
      "AMMA is still in development. Its rules and content have not been clinically validated.",
    ],
    repository: "https://github.com/Uswafatima111/amma",
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

export function nextProject(slug: ProjectSlug) {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
}
