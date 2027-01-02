// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { getLocation } from "../data/locations";
import { doors, route, snap } from "../minimap/network";
import { useExperience } from "../store/useExperience";
import { surface } from "../worldGeometry";
import { GATE_ROBOT_SPOT, TOUR_STOPS, useTour } from "./store";
import { computeObstacleAvoidance } from "./TourRobot";
import { atHeight } from "../worldGeometry";

describe("Robot Tour Guide (RoboPTI)", () => {
  beforeEach(() => {
    localStorage.clear();
    useExperience.setState({
      started: true,
      activeLocationId: null,
      visitedLocationIds: [],
      destination: null,
      mapOpen: false,
      helpOpen: false,
      completionOpen: false,
    });
    useTour.setState({
      phase: "idle",
      stopIndex: 0,
      arrived: false,
      waitingForPlayer: false,
      promptedAtGate: false,
    });
  });

  it("connects every curated tour stop to the road network from Gerbang UMS", () => {
    const gateVertex = snap(surface(GATE_ROBOT_SPOT.x, GATE_ROBOT_SPOT.z));
    for (const id of TOUR_STOPS) {
      expect(getLocation(id)).not.toBeNull();
      const goal = doors.get(id);
      expect(goal).toBeDefined();
      expect(route(gateVertex, goal!).length).toBeGreaterThan(0);
    }
  });

  it("runs the full gate prompt -> intro -> guide -> auto-info & stamp -> next -> stop flow", () => {
    const tour = useTour.getState();

    // Approaching Gerbang UMS opens the choice prompt
    tour.openPrompt();
    expect(useTour.getState().phase).toBe("prompt");
    expect(useTour.getState().promptedAtGate).toBe(true);

    // Choosing "Ikuti Tur Robot" shows intro and sets road navigation line
    tour.startTour();
    expect(useTour.getState().phase).toBe("intro");
    expect(useExperience.getState().destination).toBe(TOUR_STOPS[0]);

    // Begin guiding toward first stop
    tour.beginGuiding();
    expect(useTour.getState().phase).toBe("guiding");

    // Reaching waiting robot opens official location modal and awards stamp
    tour.triggerStopInfo();
    expect(useTour.getState().phase).toBe("explaining");
    expect(useExperience.getState().activeLocationId).toBe(TOUR_STOPS[0]);
    expect(useExperience.getState().visitedLocationIds).toContain(TOUR_STOPS[0]);

    // Closing location modal pauses briefly to celebrate then resumes guiding to stop #2
    useExperience.getState().closeLocation();
    tour.advanceAfterInfo();
    expect(useTour.getState().phase).toBe("celebrating");
    expect(useTour.getState().stopIndex).toBe(1);
    expect(useExperience.getState().destination).toBe(TOUR_STOPS[1]);

    tour.resumeAfterCelebrate();
    expect(useTour.getState().phase).toBe("guiding");

    // Stopping tour anytime clears route and returns to free exploration
    tour.stopTour();
    expect(useTour.getState().phase).toBe("idle");
    expect(useExperience.getState().destination).toBeNull();
  });

  it("summons the robot to approach the player before starting the tour", () => {
    const tour = useTour.getState();
    tour.summonRobot();
    expect(useTour.getState().phase).toBe("summoning");
    expect(useExperience.getState().destination).toBeNull();

    tour.stopTour();
    expect(useTour.getState().phase).toBe("idle");
  });

  it("allows dismissing the gate prompt to explore freely", () => {
    const tour = useTour.getState();
    tour.openPrompt();
    tour.dismissPrompt();
    expect(useTour.getState().phase).toBe("idle");
    expect(useTour.getState().promptedAtGate).toBe(true);
    expect(useExperience.getState().destination).toBeNull();
  });

  it("supports a replay tour cleanly when all 15 passport stamps are already collected", () => {
    useExperience.setState({ visitedLocationIds: [...TOUR_STOPS] });
    const tour = useTour.getState();
    tour.startTour();
    expect(useTour.getState().phase).toBe("intro");
    expect(useTour.getState().stopIndex).toBe(0);
    expect(useExperience.getState().destination).toBe(TOUR_STOPS[0]);

    tour.beginGuiding();
    tour.triggerStopInfo();
    useExperience.getState().closeLocation();
    tour.advanceAfterInfo();
    expect(useTour.getState().phase).toBe("celebrating");
    expect(useTour.getState().stopIndex).toBe(1);
    expect(useExperience.getState().visitedLocationIds).toHaveLength(15);
  });

  it("sidesteps left/right cleanly at constant hover height to avoid passing buses", () => {
    const up = surface(0, 10);
    const robotPos = atHeight(up, 1.2);
    const busPos = atHeight(surface(1.2, 10), 0.2);
    const farPlayer = atHeight(surface(0, 30), 0.9);
    const res = computeObstacleAvoidance(
      robotPos,
      up,
      [busPos],
      [],
      [],
      farPlayer,
    );
    expect(res.hoverHeight).toBeCloseTo(1.2, 2);
    expect(res.lateralOffset.length()).toBeGreaterThan(1.5);
  });
});
