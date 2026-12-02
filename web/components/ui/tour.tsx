"use client";

import { useEffect, useState, useCallback, createContext, useContext, type ReactNode } from "react";
import { X, ChevronRight, CheckCircle2, HelpCircle, Keyboard, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Stack } from "@/components/layout/stack";

export interface TourStep {
  id: string;
  selector: string;
  title: string;
  description: string;
  position: "top" | "bottom" | "left" | "right" | "center";
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface TourContextValue {
  isActive: boolean;
  currentStep: number;
  steps: TourStep[];
  startTour: (steps: TourStep[]) => void;
  nextStep: () => void;
  prevStep: () => void;
  endTour: () => void;
  skipTour: () => void;
}

const TourContext = createContext<TourContextValue | null>(null);

export function TourProvider({ children }: { children: ReactNode }) {
  const [isActive, setIsActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [steps, setSteps] = useState<TourStep[]>([]);

  const startTour = useCallback((tourSteps: TourStep[]) => {
    setSteps(tourSteps);
    setCurrentStep(0);
    setIsActive(true);
  }, []);

  const nextStep = useCallback(() => {
    setCurrentStep((prev) => {
      const next = prev + 1;
      if (next >= steps.length) {
        setIsActive(false);
        return 0;
      }
      return next;
    });
  }, [steps.length]);

  const prevStep = useCallback(() => {
    setCurrentStep((prev) => Math.max(0, prev - 1));
  }, []);

  const endTour = useCallback(() => {
    setIsActive(false);
    setCurrentStep(0);
  }, []);

  const skipTour = useCallback(() => {
    setIsActive(false);
    setCurrentStep(0);
  }, []);

  return (
    <TourContext.Provider
      value={{
        isActive,
        currentStep,
        steps,
        startTour,
        nextStep,
        prevStep,
        endTour,
        skipTour,
      }}
    >
      {children}
      {isActive && steps.length > 0 && <TourOverlay />}
    </TourContext.Provider>
  );
}

export function useTour() {
  const ctx = useContext(TourContext);
  if (!ctx) {
    throw new Error("useTour must be used within a <TourProvider />");
  }
  return ctx;
}

function TourOverlay() {
  const { isActive, currentStep, steps, nextStep, prevStep, endTour, skipTour } = useTour();
  const step = steps[currentStep];
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!step) return;

    const findTarget = () => {
      const el = document.querySelector(step.selector);
      if (el) {
        setTargetRect(el.getBoundingClientRect());
      } else {
        setTimeout(findTarget, 100);
      }
    };

    findTarget();

    const handleResize = () => findTarget();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [step]);

  if (!step) return null;

  const overlayStyle: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    backgroundColor: "rgba(11, 31, 26, 0.85)",
    zIndex: 9998,
    pointerEvents: "none",
  };

  const spotlightStyle: React.CSSProperties = targetRect
    ? {
        position: "fixed",
        top: targetRect.top - 8,
        left: targetRect.left - 8,
        width: targetRect.width + 16,
        height: targetRect.height + 16,
        borderRadius: "12px",
        boxShadow: "0 0 0 9999px rgba(11, 31, 26, 0.85), 0 0 0 2px var(--primary)",
        zIndex: 9999,
        pointerEvents: "auto",
        transition: "all 300ms cubic-bezier(0.4, 0, 0.2, 1)",
      }
    : { display: "none" };

  const tooltipStyle: React.CSSProperties = targetRect
    ? {
        position: "fixed",
        zIndex: 10000,
        maxWidth: 320,
        pointerEvents: "auto",
        ...getTooltipPosition(targetRect, step.position),
      }
    : { display: "none" };

  return (
    <>
      <div style={overlayStyle} onClick={skipTour} aria-hidden="true" />
      <div style={spotlightStyle} aria-hidden="true" />
      <div style={tooltipStyle} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
        <Card className="shadow-elevation3 border-primary/30">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-primary mb-2">
                  <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Step {currentStep + 1} of {steps.length}</span>
                </div>
                <h3 className="text-lg font-semibold text-foreground">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{step.description}</p>
                {step.action && (
                  <Button
                    asChild
                    onClick={() => {
                      step.action?.onClick();
                      nextStep();
                    }}
                    className="mt-4"
                    size="sm"
                  >
                    <a href="#" onClick={(e) => e.preventDefault()}>
                      {step.action.label}
                      <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </Button>
                )}
              </div>
              <button
                onClick={skipTour}
                className="flex-shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Skip tour"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {steps.map((_, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "h-1.5 w-1.5 rounded-full transition-colors",
                      idx === currentStep ? "bg-primary" : "bg-border"
                    )}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                {currentStep > 0 && (
                  <Button variant="ghost" size="sm" onClick={prevStep}>
                    Back
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={currentStep === steps.length - 1 ? endTour : nextStep}
                  className="min-w-[80px]"
                >
                  {currentStep === steps.length - 1 ? "Finish" : "Next"}
                  {currentStep < steps.length - 1 && (
                    <ChevronRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function getTooltipPosition(rect: DOMRect, position: TourStep["position"]) {
  const tooltipWidth = 340;
  const tooltipHeight = 200;
  const gap = 16;

  let top = 0;
  let left = 0;

  switch (position) {
    case "bottom":
      top = rect.bottom + gap;
      left = rect.left + rect.width / 2 - tooltipWidth / 2;
      break;
    case "top":
      top = rect.top - tooltipHeight - gap;
      left = rect.left + rect.width / 2 - tooltipWidth / 2;
      break;
    case "right":
      top = rect.top + rect.height / 2 - tooltipHeight / 2;
      left = rect.right + gap;
      break;
    case "left":
      top = rect.top + rect.height / 2 - tooltipHeight / 2;
      left = rect.left - tooltipWidth - gap;
      break;
    case "center":
    default:
      top = window.innerHeight / 2 - tooltipHeight / 2;
      left = window.innerWidth / 2 - tooltipWidth / 2;
      break;
  }

  // Keep on screen
  left = Math.max(16, Math.min(left, window.innerWidth - tooltipWidth - 16));
  top = Math.max(16, Math.min(top, window.innerHeight - tooltipHeight - 16));

  return { top, left };
}

// Default dashboard tour steps
export const DASHBOARD_TOUR_STEPS: TourStep[] = [
  {
    id: "journal",
    selector: '[href="/journal"]',
    title: "Daily Journal",
    description: "Write reflections. Orovi surfaces patterns and remembers what matters — only what you allow.",
    position: "bottom",
    action: { label: "Try journaling", onClick: () => window.location.href = "/journal/today" },
  },
  {
    id: "focus",
    selector: '[href="/focus"]',
    title: "Focus Sessions",
    description: "Pick a task. Orovi protects your attention, tracks progress, and learns your best hours.",
    position: "bottom",
    action: { label: "Start focus", onClick: () => window.location.href = "/focus/start" },
  },
  {
    id: "ai",
    selector: '[href="/ai"]',
    title: "Ask Orovi Anything",
    description: "Your AI assistant knows your context. Try \"Plan my day\" or \"Summarize this week.\"",
    position: "bottom",
    action: { label: "Open AI chat", onClick: () => window.location.href = "/ai" },
  },
  {
    id: "growth",
    selector: '[href="/growth-graph"]',
    title: "Growth Graph",
    description: "See your life areas, goals, and progress in one living map. It updates as you work.",
    position: "top",
    action: { label: "Explore Growth Graph", onClick: () => window.location.href = "/growth-graph" },
  },
];
