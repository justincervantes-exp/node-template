import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

/**
 * Typed graph state. `input` is the incoming text; `output` is produced by the
 * graph. Extend this annotation as real nodes (model calls, tool calls, db
 * lookups) are added.
 */
export const ExampleStateAnnotation = Annotation.Root({
  input: Annotation<string>(),
  output: Annotation<string>(),
});

export type ExampleState = typeof ExampleStateAnnotation.State;

/** Single pass-through node. */
function todoNode(state: ExampleState): Partial<ExampleState> {
  // TODO(seam): real node logic (call the AI model / tools / Postgres) goes
  // here. For now it simply echoes the input to the output channel.
  return { output: state.input };
}

/** Build + compile the StateGraph: START → todoNode → END. */
export function buildExampleGraph() {
  const graph = new StateGraph(ExampleStateAnnotation)
    .addNode("todoNode", todoNode)
    .addEdge(START, "todoNode")
    .addEdge("todoNode", END);

  return graph.compile();
}

/** Compiled graph instance. Nothing invokes it yet — it is a seam. */
export const exampleGraph = buildExampleGraph();
