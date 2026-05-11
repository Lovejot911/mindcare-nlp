import { Ambulance, Brain, HeartPulse, Moon, PhoneCall, ShieldAlert, Stethoscope } from "lucide-react";
import { CRISIS_RESOURCES, SAFE_BOUNDARY_TEXT } from "@/lib/safety";

const doctorTypes = [
  {
    icon: Brain,
    title: "Counselor",
    text: "Stress, study pressure, adjustment, relationship worries, and first-line emotional support."
  },
  {
    icon: HeartPulse,
    title: "Clinical psychologist",
    text: "Anxiety, panic, low mood, behavior patterns, assessments, and structured therapy support."
  },
  {
    icon: Stethoscope,
    title: "Psychiatrist",
    text: "Severe distress, safety risk, complex symptoms, or when a medical evaluation is needed."
  },
  {
    icon: Ambulance,
    title: "Emergency care",
    text: "Immediate danger, self-harm risk, violence risk, confusion, or inability to stay safe."
  }
];

export function ResourcesView() {
  return (
    <section className="page-stack">
      <header className="page-header">
        <span className="eyebrow">Resources</span>
        <h1>Safety contacts and care paths</h1>
        <p>{SAFE_BOUNDARY_TEXT}</p>
      </header>

      <div className="resource-band danger-band">
        <ShieldAlert size={24} aria-hidden />
        <div>
          <h2>Crisis support in India</h2>
          <p>Use these contacts when there is immediate danger, self-harm risk, or risk to another person.</p>
        </div>
      </div>

      <div className="grid two">
        {CRISIS_RESOURCES.map((resource) => (
          <a className="info-card" href={resource.url} key={resource.contact} target="_blank" rel="noreferrer">
            <PhoneCall size={22} aria-hidden />
            <h3>{resource.name}</h3>
            <strong>{resource.contact}</strong>
            <p>{resource.description}</p>
          </a>
        ))}
      </div>

      <div className="section-heading">
        <h2>Doctor-type recommendations</h2>
        <p>The chatbot suggests categories only. It does not diagnose or prescribe.</p>
      </div>

      <div className="grid four">
        {doctorTypes.map((item) => {
          const Icon = item.icon;
          return (
            <article className="info-card compact" key={item.title}>
              <Icon size={22} aria-hidden />
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          );
        })}
      </div>

      <div className="section-heading">
        <h2>First-aid coping steps</h2>
      </div>
      <div className="steps-strip">
        <div>
          <Moon size={20} aria-hidden />
          <strong>Ground</strong>
          <span>Name 5 things you see, 4 feel, 3 hear, 2 smell, 1 taste.</span>
        </div>
        <div>
          <HeartPulse size={20} aria-hidden />
          <strong>Breathe</strong>
          <span>In for 4 counts, out for 6 counts, repeat 5 times.</span>
        </div>
        <div>
          <PhoneCall size={20} aria-hidden />
          <strong>Connect</strong>
          <span>Send one short message to a trusted person.</span>
        </div>
      </div>
    </section>
  );
}
