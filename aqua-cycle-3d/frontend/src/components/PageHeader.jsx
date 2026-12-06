import { motion } from "framer-motion";

export default function PageHeader({ eyebrow, title, description, actions, meta }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="mb-7 flex flex-col gap-5 border-b border-white/[0.07] pb-7 sm:flex-row sm:items-end sm:justify-between"
    >
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-semibold leading-tight sm:text-[30px]">{title}</h1>
        {description && <p className="mt-2.5 max-w-xl text-sm leading-relaxed">{description}</p>}
        {meta}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </motion.header>
  );
}
