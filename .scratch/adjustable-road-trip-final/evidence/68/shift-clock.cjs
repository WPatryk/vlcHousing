// Throwaway proof preload (NODE_OPTIONS=--require): moves every Node process's clock to SHIFT_CLOCK_TO while time keeps running.
const RealDate = Date;
const realNow = RealDate.now;
const offsetMs = RealDate.parse(process.env.SHIFT_CLOCK_TO) - realNow();
RealDate.now = () => realNow() + offsetMs;
globalThis.Date = new Proxy(RealDate, {
  construct: (target, args, newTarget) => Reflect.construct(target, args.length === 0 ? [RealDate.now()] : args, newTarget),
});
if (process.argv.some(arg => arg.includes("next"))) console.error(`[shift-clock] pid ${process.pid} now ${new Date().toISOString()}`);
