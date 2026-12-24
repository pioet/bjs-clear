"use client"

import { Children, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactElement, type ReactNode } from "react"
import { ArrowUp, ChevronLeft, ChevronRight, DoorOpen, Heart, MessageSquare, ThumbsDown, ThumbsUp, Wrench } from "lucide-react"
import { lineDetailData } from "@/lib/json-loader"
import { emitFeedback, type Feedback, type FeedbackContext, type FeedbackTarget } from "@/lib/feedback"

type Request = { context: FeedbackContext; target: FeedbackTarget | { kind: "add" } }
const field = "min-h-11 min-w-0 rounded-lg bg-foreground/5 px-3 text-base placeholder:text-sm focus-visible:outline-primary"
const rating = "secondary-action flex-1 gap-2 rounded-lg text-sm"
const menuItem = "row-action w-full rounded-lg px-2 text-sm font-medium [&>svg]:size-[18px] [&>svg]:text-muted-foreground"

const feedbackMessages: Record<Feedback["action"], string> = {
  accurate: "已标记为准确",
  inaccurate: "已标记为不准确",
  correct: "车门编号纠正已提交",
  repair: "维修反馈已提交",
  other: "其他反馈已提交",
  add: "设施补充建议已提交",
}

type Selection = Request & { anchor: HTMLButtonElement; key: string; rowEnd?: number }

export function useFeedback() {
  const [selection, select] = useState<Selection>()
  const [receipt, setReceipt] = useState<{ id: string; action: Feedback["action"] }>()

  useEffect(() => {
    if (!receipt) return
    const timer = window.setTimeout(() => setReceipt(undefined), 4000)
    return () => window.clearTimeout(timer)
  }, [receipt])

  useEffect(() => {
    if (!selection) return
    function dismiss(event: globalThis.MouseEvent) {
      if (event.target instanceof Element && !event.target.closest("[data-feedback]")) select(undefined)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        selection?.anchor.focus({ preventScroll: true })
        select(undefined)
      }
    }
    document.addEventListener("click", dismiss, true)
    document.addEventListener("keydown", escape)
    return () => {
      document.removeEventListener("click", dismiss, true)
      document.removeEventListener("keydown", escape)
    }
  }, [selection])

  function trigger(context: FeedbackContext, target: Request["target"]) {
    const key = JSON.stringify([context, target])
    const expanded = selection?.key === key
    return {
      "data-feedback": "trigger",
      "aria-expanded": expanded,
      onClick(event: MouseEvent<HTMLButtonElement>) {
        const anchor = event.currentTarget
        const tiles = anchor.closest("[data-tiles]")
        const bottom = anchor.getBoundingClientRect().bottom
        const rowEnd = tiles && Array.from(tiles.children).filter(tile =>
          !tile.matches('[data-feedback="card"]') && tile.getBoundingClientRect().top < bottom
        ).length
        select(expanded ? undefined : { context, target, key, anchor, rowEnd: rowEnd ?? undefined })
        setReceipt(undefined)
      },
    }
  }

  function submit(feedback: Feedback) {
    const id = Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-")
    emitFeedback({ type: "submit", id, feedback })
    setReceipt({ id, action: feedback.action })
    select(undefined)
  }

  function card(context: FeedbackContext, kind: Request["target"]["kind"], door?: number) {
    if (!selection || selection.target.kind !== kind || selection.context.lineId !== context.lineId ||
        selection.context.station !== context.station || selection.context.side !== context.side ||
        (selection.target.kind === "facility" && selection.target.door !== door)) return null
    return <FeedbackCard key={selection.key} selection={selection} submit={submit} />
  }

  const toast = receipt && <FeedbackToast key={receipt.id} action={receipt.action} undo={() => {
    emitFeedback({ type: "undo", id: receipt.id })
    setReceipt(undefined)
  }} />
  return { trigger, card, toast }
}

function FeedbackToast({ action, undo }: { action: Feedback["action"]; undo: () => void }) {
  const pill = useRef<HTMLDivElement>(null)
  const heart = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const bar = pill.current!
    const icon = heart.current!
    if (!icon.animate) return

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const glow = icon.animate(
        [{ opacity: 1 }, { opacity: 0.5 }, { opacity: 1 }],
        { duration: 850, iterations: 2, easing: "ease-in-out" }
      )
      return () => glow.cancel()
    }

    const rise = bar.animate(
      [{ transform: "translateY(16px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }],
      { duration: 240, easing: "ease-out" }
    )
    // Animate the wrapper so the heart can jump above the pill without moving the text.
    const jump = icon.animate([
      { offset: 0, transform: "none", easing: "ease-in" },
      { offset: 0.10, transform: "translateY(3px) scale(.82)", easing: "ease-out" },
      { offset: 0.32, transform: "translateY(-30px) scale(1.55) rotate(-6deg)", easing: "ease-in" },
      { offset: 0.52, transform: "translateY(2px) scale(.88)", easing: "ease-out" },
      { offset: 0.69, transform: "translateY(-15px) scale(1.3) rotate(4deg)", easing: "ease-in" },
      { offset: 0.85, transform: "translateY(2px) scale(.94)", easing: "ease-out" },
      { offset: 1, transform: "none" },
    ], { delay: 300, duration: 1340 })
    return () => {
      rise.cancel()
      jump.cancel()
    }
  }, [])

  return (
    <div role="status" className="pointer-events-none absolute inset-x-2 bottom-4 z-20 flex justify-center">
      <div ref={pill} className="pointer-events-auto flex items-center gap-2.5 rounded-full bg-foreground pl-4 text-sm font-medium text-background shadow-md">
        <span ref={heart} aria-hidden="true" className="pointer-events-none shrink-0 text-sky-400 drop-shadow-sm dark:text-sky-600">
          <Heart className="size-5 fill-current" />
        </span>
        {feedbackMessages[action]}
        <span aria-hidden="true" className="ml-1 h-3.5 w-px bg-background/25" />
        <button className="min-h-11 rounded-full pr-4 pl-1 text-xs" onClick={undo}>撤销</button>
      </div>
    </div>
  )
}

// Insert the card after the selected visual row, even when facility tags wrap.
export function FeedbackTiles({ children, card }: { children: ReactNode; card: ReactElement<{ selection: Selection }> | null }) {
  const tiles = Children.toArray(children)
  if (card) tiles.splice(card.props.selection.rowEnd ?? tiles.length, 0, card)
  return <div data-tiles className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{tiles}</div>
}

function FeedbackCard({ selection, submit }: { selection: Selection; submit: (data: Feedback) => void }) {
  const { context, target, anchor } = selection
  const [view, setView] = useState<"menu" | "doors" | "other">("menu")
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const card = ref.current!
    function align() {
      const rect = anchor.getBoundingClientRect()
      card.style.setProperty("--tip", rect.left + rect.width / 2 - card.getBoundingClientRect().left + "px")
    }
    align()
    card.scrollIntoView({ block: "nearest" })
    const observer = new ResizeObserver(align)
    observer.observe(card)
    return () => observer.disconnect()
  }, [anchor, view])

  const [description, setDescription] = useState("")
  const [door, setDoor] = useState("")
  const [facility, setFacility] = useState("")
  const note = description.trim()
  const canAdd = /^\d+$/.test(door) && Number.isSafeInteger(Number(door)) && Number(door) > 0 && !!facility.trim()

  return <div ref={ref} data-feedback="card" className="relative min-w-0 basis-full scroll-mb-3 rounded-xl border border-foreground/10 bg-card text-card-foreground shadow-sm motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150">
    <span aria-hidden className="pointer-events-none absolute -top-1.5 size-2.5 -translate-x-1/2 rotate-45 border-t border-l border-foreground/10 bg-card"
      style={{ left: "clamp(14px, var(--tip), 100% - 14px)" }} />
    {target.kind === "add" ? <form className="space-y-3 p-3" onSubmit={e => {
      e.preventDefault()
      if (canAdd) submit({ ...context, action: "add", door: Number(door), facility: facility.trim() })
    }}>
      <div className="flex gap-3">
        <label className="flex w-24 flex-col gap-1.5 text-sm font-medium">车门号
          <input className={field} inputMode="numeric" placeholder="如 08" value={door}
            onChange={e => setDoor(e.target.value.trim())} />
        </label>
        <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-medium">设施
          <input className={field} placeholder="如 楼梯、A 出口" maxLength={100}
            value={facility} onChange={e => setFacility(e.target.value)} />
        </label>
      </div>
      <button className="primary-action min-h-11 w-full rounded-lg text-sm disabled:bg-foreground/5 disabled:text-muted-foreground" disabled={!canAdd}>提交</button>
    </form> : view === "menu" ? (
      <div className="p-2">
        <div className="flex gap-2 p-1 pb-2">
          <button type="button" className={rating} onClick={() => submit({ ...context, ...target, action: "accurate" })}>
            <ThumbsUp className="size-4" />准确
          </button>
          <button type="button" className={rating} onClick={() => submit({ ...context, ...target, action: "inaccurate" })}>
            <ThumbsDown className="size-4" />不准确
          </button>
        </div>
        {target.kind === "facility" && <>
          <button type="button" className={menuItem} onClick={() => setView("doors")}>
            <DoorOpen />纠正车门编号
            <ChevronRight className="ml-auto opacity-70" />
          </button>
          <button type="button" className={menuItem} onClick={() => submit({ ...context, ...target, action: "repair" })}>
            <Wrench />维修
          </button>
        </>}
        <button type="button" className={menuItem} onClick={() => setView("other")}>
          <MessageSquare />其他
          <ChevronRight className="ml-auto opacity-70" />
        </button>
      </div>
    ) : (
      <div className="px-3 pb-3">
        <div className="flex min-h-12 items-center gap-1 text-sm">
          <button type="button" aria-label="返回反馈选项" className="icon-action -ml-3" onClick={() => setView("menu")}>
            <ChevronLeft className="size-5" />
          </button>
          <span className="font-semibold">{view === "doors" ? "选择车门编号" : "其他反馈"}</span>
          {view === "doors" && target.kind === "facility" && (
            <span className="ml-auto text-xs text-muted-foreground">原 {String(target.door).padStart(2, "0")} 号</span>
          )}
        </div>
        {view === "doors" && target.kind === "facility" ? (
          <DoorPicker lineName={context.lineName} current={target.door}
            onSelect={correctedDoor => submit({ ...context, ...target, action: "correct", correctedDoor })} />
        ) : (
          <form className="flex flex-col rounded-xl bg-muted p-1 focus-within:ring-1 focus-within:ring-primary/50" onSubmit={e => {
            e.preventDefault()
            if (note) submit({ ...context, ...target, action: "other", description: note })
          }}>
            <textarea autoFocus rows={3} className="w-full resize-none bg-transparent p-2 text-base outline-none placeholder:text-sm"
              placeholder="请描述你遇到的问题" aria-label="其他反馈" value={description} maxLength={500} onChange={e => setDescription(e.target.value)} />
            <button aria-label="发送反馈" className="group grid size-11 place-items-center self-end rounded-full" disabled={!note}>
              <ArrowUp className="size-8 rounded-full bg-primary p-1.5 text-primary-foreground group-disabled:bg-foreground/10 group-disabled:text-muted-foreground" />
            </button>
          </form>
        )}
      </div>
    )}
  </div>
}

function DoorPicker({ lineName, current, onSelect }: { lineName: string; current: number; onSelect: (door: number) => void }) {
  const line = lineDetailData[lineName]
  // Some lines have recorded door numbers above the configured count.
  const count = Math.max(current, line.door_num, ...line.stations.flatMap(({ up, down }) =>
    [...Object.keys(up?.doors ?? {}), ...Object.keys(down?.doors ?? {})].map(Number)
  ))
  const grid = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const list = grid.current!
    const selected = list.children[current - 1] as HTMLElement
    list.scrollTop = selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2
  }, [current])

  return <div ref={grid} className="relative grid max-h-55 grid-cols-[repeat(auto-fit,minmax(40px,1fr))] gap-2 overflow-y-auto overscroll-contain">
    {Array.from({ length: count }, (_, index) => {
      const number = index + 1
      return <button key={number} type="button" disabled={number === current} aria-current={number === current}
        className="min-h-11 rounded-lg bg-muted text-base font-medium tabular-nums enabled:hover:bg-primary/10 enabled:active:bg-primary/20 disabled:cursor-default disabled:bg-primary disabled:text-primary-foreground"
        onClick={() => onSelect(number)}>
        {String(number).padStart(2, "0")}
      </button>
    })}
  </div>
}
