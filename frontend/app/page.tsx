import { Hand, Hash, Moon } from "lucide-react";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const modules = [
  { icon: Hand, title: "Palm AI", text: "Upload a palm image for a computer-vision based reflection." },
  { icon: Moon, title: "Dream AI", text: "Explore the symbols and themes in your dreams." },
  { icon: Hash, title: "Numerology AI", text: "Calculate your core numbers with transparent steps." },
];

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <section className="mx-auto max-w-4xl px-5 py-24 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-ink sm:text-6xl">
            Discover More About Yourself with{" "}
            <span className="text-primary">AI</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
            Explore palm patterns, understand your dreams, and discover numerology insights
            through one intelligent platform.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button href="/register" size="lg">Get Started</Button>
            <Button href="/features" variant="outline" size="lg">Explore Features</Button>
          </div>
        </section>

        <section className="bg-surface py-16">
          <div className="mx-auto grid max-w-6xl gap-5 px-5 md:grid-cols-3">
            {modules.map(({ icon: Icon, title, text }) => (
              <Card key={title}>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-lavender text-primary">
                  <Icon size={22} />
                </span>
                <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
                <p className="mt-2 text-sm text-muted">{text}</p>
              </Card>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
