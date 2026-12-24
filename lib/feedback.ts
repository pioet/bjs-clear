import { BUILD_DATE } from "./build-info"
import type { LineDirection, MetroLine } from "./metro-data"

export function feedbackContext(source: "station" | "route", line: MetroLine, station: string, direction: LineDirection) {
  return {
    source, lineId: line.id, lineName: line.name, station,
    direction: direction.name, side: direction.side, buildDate: BUILD_DATE,
  }
}

export type FeedbackContext = ReturnType<typeof feedbackContext>
export type FeedbackTarget =
  | { kind: "facility"; door: number; facility: string }
  | { kind: "doorSide"; doorSide: string }

export type Feedback = FeedbackContext & (
  | (FeedbackTarget & { action: "accurate" | "inaccurate" })
  | (FeedbackTarget & { action: "other"; description: string })
  | (Extract<FeedbackTarget, { kind: "facility" }> & (
      | { action: "correct"; correctedDoor: number }
      | { action: "repair" }
    ))
  | { action: "add"; door: number; facility: string }
)

export type FeedbackEvent =
  | { type: "submit"; id: string; feedback: Feedback }
  | { type: "undo"; id: string }

declare global {
  interface WindowEventMap {
    "metro:feedback": CustomEvent<FeedbackEvent>
  }
}

// Frontend integration point. No network request or persistence.
export function emitFeedback(detail: FeedbackEvent) {
  window.dispatchEvent(new CustomEvent("metro:feedback", { detail }))
}
