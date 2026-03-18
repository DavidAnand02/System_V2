import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronRight, 
  ChevronLeft, 
  X, 
  Play, 
  Info, 
  Target, 
  Zap, 
  Brain, 
  Activity,
  BarChart3,
  Clock,
  Trophy,
  Plus
} from 'lucide-react';

interface Step {
  title: string;
  content: string;
  targetId?: string;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  page?: string;
  action?: () => void;
  icon?: React.ReactNode;
}

interface WalkthroughProps {
  onClose: () => void;
  onNavigate: (page: string) => void;
}

const Walkthrough: React.FC<WalkthroughProps> = ({ onClose, onNavigate }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [targetRadius, setTargetRadius] = useState<string>('0px');
  const [panelStyle, setPanelStyle] = useState<React.CSSProperties>({});
  const panelRef = React.useRef<HTMLDivElement>(null);

  const steps: Step[] = useMemo(() => [
    {
      title: "Welcome to the System",
      content: "Greetings, Player. You have been granted access to the Neural Interface. This walkthrough will guide you through the core protocols of your evolution.",
      position: 'center',
      icon: <Zap className="w-6 h-6 text-system-accent" />
    },
    // DASHBOARD
    {
      title: "The Dashboard",
      content: "This is your central command. From here, you can access all system modules: Status, Skills, Quests, Jobs, and the Chronicle.",
      targetId: "dashboard-nav",
      position: 'bottom',
      page: 'landing',
      icon: <Target className="w-6 h-6 text-system-accent" />
    },
    {
      title: "System Notification",
      content: "The system provides real-time advice and insights here. Pay attention to these directives to optimize your growth path.",
      targetId: "dashboard-advice",
      position: 'bottom',
      page: 'landing',
      icon: <Info className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Neural Status",
      content: "Your Status page displays your core attributes. Let's examine your current biological and neural standing.",
      targetId: "nav-status",
      position: 'top',
      page: 'landing',
      icon: <Activity className="w-6 h-6 text-system-accent" />
    },
    // STATUS PAGE
    {
      title: "Rank & Level",
      content: "Your overall Rank and Level are calculated based on your total stats. Higher levels unlock more complex system functions.",
      targetId: "status-rank-card",
      position: 'bottom',
      page: 'status',
      icon: <Trophy className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Attribute Matrix",
      content: "The Radar Chart visualizes your current balance across Intelligence, Strength, Willpower, and more. A balanced matrix is key to stability.",
      targetId: "status-radar",
      position: 'right',
      page: 'status',
      icon: <Brain className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Equipped Assets",
      content: "View your currently active Job, Title, and Belief. These are the primary modifiers of your base stats.",
      targetId: "status-equipped",
      position: 'left',
      page: 'status',
      icon: <Zap className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Active Effects",
      content: "Every Job, Title, and Belief you possess contributes to your total power. You can manage and edit these effects here.",
      targetId: "status-effects-list",
      position: 'top',
      page: 'status',
      icon: <Activity className="w-6 h-6 text-system-accent" />
    },
    // JOBS PAGE
    {
      title: "Job Classifications",
      content: "Jobs represent your professional path. They offer significant stat boosts and unique effects as you level them up.",
      targetId: "nav-jobs",
      position: 'top',
      page: 'landing',
      icon: <Target className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Job Selection",
      content: "You can equip one primary job. Leveling a job requires dedicated time and effort, rewarding you with permanent stat increases.",
      targetId: "jobs-list",
      position: 'right',
      page: 'jobs',
      icon: <Zap className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Job Advancement",
      content: "Track your progress toward the next job level. Each level-up strengthens the passive effects associated with the job.",
      targetId: "job-progress-card",
      position: 'left',
      page: 'jobs',
      icon: <Activity className="w-6 h-6 text-system-accent" />
    },
    // SKILLS PAGE
    {
      title: "Skill Repository",
      content: "Skills are the building blocks of your power. Log hours into skills to gain experience and increase your core stats.",
      targetId: "nav-skills",
      position: 'top',
      page: 'landing',
      icon: <Zap className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Folders & Organization",
      content: "Organize your skills into folders to keep your interface clean. You can toggle between list and folder views here.",
      targetId: "skills-folder-btn",
      position: 'bottom',
      page: 'skills',
      icon: <Info className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Adding New Skills",
      content: "Use the '+' button to initialize a new skill. Define its type and the stats it should reward upon leveling up.",
      targetId: "skills-add-btn",
      position: 'left',
      page: 'skills',
      icon: <Plus className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Skill Analytics",
      content: "Analyze your skill growth over time. The system tracks your consistency and provides a visual representation of your mastery.",
      targetId: "skills-analytics",
      position: 'top',
      page: 'skills',
      icon: <BarChart3 className="w-6 h-6 text-system-accent" />
    },
    // QUESTS PAGE
    {
      title: "Quest Nexus",
      content: "Quests are your daily directives. Complete them to earn stat points and maintain your momentum.",
      targetId: "nav-quests",
      position: 'top',
      page: 'landing',
      icon: <Zap className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Quest Types",
      content: "Recurring quests help build habits with streaks, while One-Off quests are for specific objectives. Use the tabs to navigate your directives.",
      targetId: "quests-tabs",
      position: 'bottom',
      page: 'quests',
      icon: <Activity className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Quest Creation",
      content: "Initialize new directives here. You can set the difficulty, rewards, and penalties for each quest.",
      targetId: "quests-add-btn",
      position: 'left',
      page: 'quests',
      icon: <Plus className="w-6 h-6 text-system-accent" />
    },
    // TIMELOG PAGE
    {
      title: "The Chronicle",
      content: "The Timelog is your historical record. It tracks how you allocate your most precious resource: Time.",
      targetId: "nav-timelog",
      position: 'top',
      page: 'landing',
      icon: <Clock className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Matrix Contexts",
      content: "Categorize your time using Contexts. This allows the system to perform a 'Systemic Autopsy' on your progress.",
      targetId: "timelog-contexts",
      position: 'left',
      page: 'timelog',
      icon: <Brain className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Productivity Pulse",
      content: "This chart visualizes your activity intensity. High bars indicate peak performance windows.",
      targetId: "timelog-pulse",
      position: 'top',
      page: 'timelog',
      icon: <BarChart3 className="w-6 h-6 text-system-accent" />
    },
    {
      title: "Time Allocation",
      content: "The heatmap shows your daily distribution. Use this to ensure you are spending enough time on your primary objectives.",
      targetId: "timelog-heatmap",
      position: 'top',
      page: 'timelog',
      icon: <Clock className="w-6 h-6 text-system-accent" />
    },
    // CONCLUSION
    {
      title: "System Ready",
      content: "You are now familiar with the core protocols. Start by creating your first Skill and Job, then set your daily Quests. Evolution awaits.",
      position: 'center',
      page: 'landing',
      icon: <Play className="w-6 h-6 text-system-accent" />
    }
  ], []);

  useEffect(() => {
    const step = steps[currentStep];
    if (step.page) {
      onNavigate(step.page);
    }

    // Small delay to allow page transition and element rendering
    const timer = setTimeout(() => {
      updateTargetRect();
    }, 400); // Increased delay slightly for page transitions

    return () => clearTimeout(timer);
  }, [currentStep, steps, onNavigate]);

  const updateTargetRect = () => {
    const step = steps[currentStep];
    if (step.targetId) {
      const el = document.getElementById(step.targetId);
      if (el) {
        const rect = el.getBoundingClientRect();
        setTargetRect(rect);
        // Only scroll if it's not already visible or if we just changed steps
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        setTargetRect(null);
      }
    } else {
      setTargetRect(null);
    }
  };

  // Calculate panel position whenever targetRect or currentStep changes
  useEffect(() => {
    let targetResizeObserver: ResizeObserver | null = null;

    const calculatePosition = () => {
      // Re-fetch target rect on every calculation to handle resizes
      const step = steps[currentStep];
      let currentTargetRect = null;
      if (step.targetId) {
        const el = document.getElementById(step.targetId);
        if (el) {
          currentTargetRect = el.getBoundingClientRect();
          const style = window.getComputedStyle(el);
          setTargetRect(currentTargetRect);
          setTargetRadius(style.borderRadius);

          // If we haven't observed this element yet, do it now
          if (!targetResizeObserver) {
            targetResizeObserver = new ResizeObserver(() => {
              requestAnimationFrame(calculatePosition);
            });
            targetResizeObserver.observe(el);
          }
        } else {
          setTargetRect(null);
          setTargetRadius('0px');
        }
      } else {
        setTargetRect(null);
        setTargetRadius('0px');
      }

      if (!panelRef.current) return;

      const panel = panelRef.current;
      const panelRect = panel.getBoundingClientRect();
      const padding = 24;
      const screenPadding = 20;

      // Centering logic: If no target or position is center, let flexbox handle it
      if (!currentTargetRect || step.position === 'center') {
        setPanelStyle({
          position: 'relative',
          top: 'auto',
          left: 'auto',
          transform: 'none',
          margin: 'auto'
        });
        return;
      }

      let top = 0;
      let left = 0;

      // Initial desired position relative to target
      switch (step.position) {
        case 'top':
          top = currentTargetRect.top - panelRect.height - padding;
          left = currentTargetRect.left + currentTargetRect.width / 2 - panelRect.width / 2;
          break;
        case 'bottom':
          top = currentTargetRect.bottom + padding;
          left = currentTargetRect.left + currentTargetRect.width / 2 - panelRect.width / 2;
          break;
        case 'left':
          top = currentTargetRect.top + currentTargetRect.height / 2 - panelRect.height / 2;
          left = currentTargetRect.left - panelRect.width - padding;
          break;
        case 'right':
          top = currentTargetRect.top + currentTargetRect.height / 2 - panelRect.height / 2;
          left = currentTargetRect.right + padding;
          break;
        default:
          top = window.innerHeight / 2 - panelRect.height / 2;
          left = window.innerWidth / 2 - panelRect.width / 2;
      }

      // Viewport clamping and flipping logic
      const canFlipTop = currentTargetRect.bottom + panelRect.height + padding < window.innerHeight - screenPadding;
      const canFlipBottom = currentTargetRect.top - panelRect.height - padding > screenPadding;
      const canFlipLeft = currentTargetRect.right + panelRect.width + padding < window.innerWidth - screenPadding;
      const canFlipRight = currentTargetRect.left - panelRect.width - padding > screenPadding;

      // Flip if overflowing on preferred side and there's room on the other side
      if (step.position === 'top' && top < screenPadding && canFlipTop) {
        top = currentTargetRect.bottom + padding;
      } else if (step.position === 'bottom' && top + panelRect.height > window.innerHeight - screenPadding && canFlipBottom) {
        top = currentTargetRect.top - panelRect.height - padding;
      } else if (step.position === 'left' && left < screenPadding && canFlipLeft) {
        left = currentTargetRect.right + padding;
      } else if (step.position === 'right' && left + panelRect.width > window.innerWidth - screenPadding && canFlipRight) {
        left = currentTargetRect.left - panelRect.width - padding;
      }

      // Final clamping to ensure it stays on screen
      left = Math.max(screenPadding, Math.min(left, window.innerWidth - panelRect.width - screenPadding));
      top = Math.max(screenPadding, Math.min(top, window.innerHeight - panelRect.height - screenPadding));

      setPanelStyle({
        top: `${top}px`,
        left: `${left}px`,
        transform: 'none',
        position: 'fixed',
        margin: 0
      });
    };

    const rafId = requestAnimationFrame(calculatePosition);
    
    const panelResizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(calculatePosition);
    });

    if (panelRef.current) {
      panelResizeObserver.observe(panelRef.current);
    }

    window.addEventListener('resize', calculatePosition);
    window.addEventListener('scroll', calculatePosition, true);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', calculatePosition);
      window.visualViewport.addEventListener('scroll', calculatePosition);
    }

    return () => {
      cancelAnimationFrame(rafId);
      panelResizeObserver.disconnect();
      if (targetResizeObserver) {
        targetResizeObserver.disconnect();
      }
      window.removeEventListener('resize', calculatePosition);
      window.removeEventListener('scroll', calculatePosition, true);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', calculatePosition);
        window.visualViewport.removeEventListener('scroll', calculatePosition);
      }
    };
  }, [currentStep, steps]);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const step = steps[currentStep];

  return (
    <div className="fixed inset-0 z-[200] overflow-hidden">
      {/* Click-blocking backdrop */}
      <div 
        className="absolute inset-0 bg-transparent pointer-events-auto" 
        onClick={onClose}
      />

      {/* Fallback backdrop when no target is highlighted */}
      <AnimatePresence>
        {!targetRect && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 pointer-events-none z-[200]"
          />
        )}
      </AnimatePresence>

      {/* Highlight Box with massive shadow as backdrop */}
      <AnimatePresence mode="wait">
        {targetRect && (
          <motion.div
            key={`highlight-${currentStep}`}
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute border-2 border-system-accent shadow-[0_0_0_9999px_rgba(0,0,0,0.8),0_0_20px_rgba(0,242,255,0.5)] pointer-events-none z-[201]"
            style={{
              top: targetRect.top - 4,
              left: targetRect.left - 4,
              width: targetRect.width + 8,
              height: targetRect.height + 8,
              borderRadius: `calc(${targetRadius} + 4px)`,
              position: 'fixed'
            }}
          >
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-system-accent rounded-full animate-ping" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content Pop-up */}
      <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none z-[202]">
        <motion.div
          ref={panelRef}
          key={`content-${currentStep}`}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`
            pointer-events-auto
            max-w-[min(384px,calc(100vw-40px))] w-full bg-system-bg-panel/95 backdrop-blur-xl border border-system-accent/30 p-6 rounded-3xl shadow-2xl system-border-glow
          `}
          style={panelStyle}
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-system-accent/10 rounded-xl border border-system-accent/20">
                {step.icon}
              </div>
              <div>
                <h3 className="text-sm font-orbitron text-system-accent uppercase tracking-widest">{step.title}</h3>
                <p className="text-[10px] text-system-text-muted font-mono uppercase tracking-tighter">Step {currentStep + 1} of {steps.length}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1 text-system-text-muted hover:text-system-text transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-system-text leading-relaxed mb-6 font-light italic">
            "{step.content}"
          </p>

          <div className="flex items-center justify-between gap-4">
            <button 
              onClick={handlePrev}
              disabled={currentStep === 0}
              className="flex items-center gap-1 text-[10px] font-orbitron text-system-text-muted hover:text-system-text transition-colors disabled:opacity-0"
            >
              <ChevronLeft className="w-4 h-4" /> PREV
            </button>
            
            <div className="flex gap-1">
              {steps.map((_, i) => (
                <div 
                  key={i} 
                  className={`w-1 h-1 rounded-full transition-all duration-300 ${i === currentStep ? 'bg-system-accent w-3' : 'bg-system-bg-panel'}`} 
                />
              ))}
            </div>

            <button 
              onClick={handleNext}
              className="flex items-center gap-1 text-[10px] font-orbitron text-system-accent hover:text-system-text transition-colors"
            >
              {currentStep === steps.length - 1 ? 'FINISH' : 'NEXT'} <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Walkthrough;
