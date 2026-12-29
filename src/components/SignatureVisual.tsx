import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Avatar, PrivateBadge } from "./ui";

const MEMBERS = [
  { name: "Maya", amount: 500, path: "M 210 18 C 210 92, 62 108, 62 214" },
  { name: "Ken", amount: 437.5, path: "M 210 18 C 210 108, 210 128, 210 214" },
  { name: "Rio", amount: 312.5, path: "M 210 18 C 210 92, 358 108, 358 214" },
];

function CountUp({ value, play }: { value: number; play: boolean }) {
  const [shown, setShown] = useState(play ? value : 0);
  useEffect(() => {
    if (!play) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 780);
      const eased = 1 - (1 - t) ** 3;
      setShown(t >= 1 ? value : Math.round(value * eased * 100) / 100);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [play, value]);
  return <span className="mono">{shown.toFixed(2)}</span>;
}

export function SignatureVisual() {
  const reduce = useReducedMotion();
  const [cycle, setCycle] = useState(0);
  const [phase, setPhase] = useState(reduce ? 3 : 0);

  useEffect(() => {
    if (reduce) {
      setPhase(3);
      return;
    }
    setPhase(0);
    const timers = [
      window.setTimeout(() => setPhase(1), 500),
      window.setTimeout(() => setPhase(2), 1200),
      window.setTimeout(() => setPhase(3), 2200),
      window.setTimeout(() => setCycle((value) => value + 1), 8600),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [cycle, reduce]);

  const packets = useMemo(() => MEMBERS, []);

  return (
    <div className="stage" aria-hidden="true">
      <div className="stage-inner">
        <div className="stage-head">
          <div>
            <div className="kicker">Incoming payment</div>
            <strong>Studio payout</strong>
          </div>
          <PrivateBadge />
        </div>
        <div className="lanes">
          <div className="lane">
            <motion.div
              className="pay-card"
              key={`card-${cycle}`}
              initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: phase >= 1 ? 0.92 : 1, y: phase >= 1 ? -6 : 0, scale: 1 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            >
              <div className="kicker">Collected once</div>
              <div className="amount-lg">1,250.00 USDT</div>
              <div className="muted caption" style={{ marginTop: 6 }}>Splits into three private shares</div>
            </motion.div>

            <div className="flow-stage">
              <svg className="flow-svg" viewBox="0 0 420 230">
                {packets.map((member) => (
                  <path key={member.name} d={member.path} fill="none" stroke="var(--line-strong)" strokeWidth="1.5" />
                ))}
                {phase >= 1
                  ? packets.map((member, index) => (
                      <motion.circle
                        key={`${member.name}-${cycle}`}
                        r="11"
                        fill="var(--accent)"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: index * 0.12 }}
                      >
                        <animateMotion dur="1.15s" begin={`${index * 0.12}s`} fill="freeze" path={member.path} />
                      </motion.circle>
                    ))
                  : null}
              </svg>
            </div>

            <div className="dest-row">
              {MEMBERS.map((member) => (
                <div className="dest" key={member.name}>
                  <Avatar name={member.name} size={36} />
                  <div style={{ marginTop: 6, fontSize: 14 }}>{member.name}</div>
                  <CountUp value={member.amount} play={phase >= 3} />
                </div>
              ))}
            </div>
          </div>

          <div className="lane frost">
            <div className="kicker">Public chain</div>
            <motion.div
              className="sealed-packet"
              animate={reduce ? undefined : { y: [0, -4, 0] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
            >
              Sealed
            </motion.div>
            <div className="public-copy">
              <strong>One frosted packet</strong>
              <p className="muted caption" style={{ marginTop: 8 }}>
                Sender, recipients, amounts hidden.
              </p>
            </div>
            <div className="chain-facts">
              <div className="chain-fact"><span>Sender</span><span className="muted">Hidden</span></div>
              <div className="chain-fact"><span>Recipients</span><span className="muted">Hidden</span></div>
              <div className="chain-fact"><span>Amounts</span><span className="muted">Hidden</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
