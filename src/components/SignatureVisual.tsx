import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Avatar, PrivateBadge } from "./ui";

const MEMBERS = [
  { name: "Maya", amount: 500, path: "M 210 18 C 210 92, 62 108, 62 214" },
  { name: "Ken", amount: 437.5, path: "M 210 18 C 210 108, 210 128, 210 214" },
  { name: "Rio", amount: 312.5, path: "M 210 18 C 210 92, 358 108, 358 214" },
];

function CountUp({ value, play, reduce }: { value: number; play: boolean; reduce: boolean }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (reduce || !play) {
      setShown(value);
      return;
    }
    const from = Math.round(value * 0.72 * 100) / 100;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 780);
      const eased = 1 - (1 - t) ** 3;
      setShown(t >= 1 ? value : Math.round((from + (value - from) * eased) * 100) / 100);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [play, reduce, value]);
  return <span className="mono">{shown.toFixed(2)}</span>;
}

function Packet({
  path,
  play,
  delay,
  reduce,
  cycle,
}: {
  path: string;
  play: boolean;
  delay: number;
  reduce: boolean;
  cycle: number;
}) {
  const pathRef = useRef<SVGPathElement>(null);
  const [point, setPoint] = useState({ x: 210, y: 18 });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = pathRef.current;
    if (!node) return;
    const length = node.getTotalLength();
    const end = node.getPointAtLength(length);
    if (reduce) {
      setPoint({ x: end.x, y: end.y });
      setVisible(true);
      return;
    }
    if (!play) {
      const start = node.getPointAtLength(0);
      setPoint({ x: start.x, y: start.y });
      setVisible(false);
      return;
    }

    let frame = 0;
    let startAt = 0;
    const duration = 1150;
    const tick = (now: number) => {
      if (!startAt) startAt = now + delay;
      if (now < startAt) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const t = Math.min(1, (now - startAt) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const next = node.getPointAtLength(length * eased);
      setPoint({ x: next.x, y: next.y });
      setVisible(true);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [cycle, delay, path, play, reduce]);

  return (
    <g>
      <path ref={pathRef} d={path} fill="none" stroke="var(--line-strong)" strokeWidth="1.5" />
      <circle
        className="quantum-dot"
        data-packet="true"
        cx={point.x}
        cy={point.y}
        r="9"
        opacity={visible ? 1 : 0}
      />
    </g>
  );
}

function FlowLane({ play, reduce, cycle }: { play: boolean; reduce: boolean; cycle: number }) {
  return (
    <div className="flow-stage">
      <svg className="flow-svg" viewBox="0 0 420 230">
        {MEMBERS.map((member, index) => (
          <Packet
            key={`${member.name}-${cycle}`}
            path={member.path}
            play={play}
            delay={index * 120}
            reduce={reduce}
            cycle={cycle}
          />
        ))}
      </svg>
    </div>
  );
}

export function SignatureVisual() {
  const reduce = Boolean(useReducedMotion());
  const [cycle, setCycle] = useState(0);
  const [phase, setPhase] = useState(reduce ? 3 : 0);

  useEffect(() => {
    if (reduce) {
      setPhase(3);
      return;
    }
    setPhase(0);
    const timers = [
      window.setTimeout(() => setPhase(1), 420),
      window.setTimeout(() => setPhase(2), 1700),
      window.setTimeout(() => setPhase(3), 1900),
      window.setTimeout(() => setCycle((value) => value + 1), 8600),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [cycle, reduce]);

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
              transition={{ duration: reduce ? 0 : 0.45, ease: "easeOut" }}
            >
              <div className="kicker">Collected once</div>
              <div className="amount-lg">1,250.00 <span>USDT</span></div>
              <div className="muted caption" style={{ marginTop: 6 }}>Splits into three private shares</div>
            </motion.div>

            <FlowLane play={phase >= 1} reduce={reduce} cycle={cycle} />

            <div className="dest-row">
              {MEMBERS.map((member) => (
                <div className="dest" key={member.name}>
                  <Avatar name={member.name} size={36} />
                  <div style={{ marginTop: 6, fontSize: 14 }}>{member.name}</div>
                  <CountUp value={member.amount} play={phase >= 3} reduce={reduce} />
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
