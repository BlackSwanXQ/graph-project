package com.example.graphproject.visitor;

import com.example.graphproject.model.Graph;

import java.util.*;

public class GraphAnalyzer {

    public static AnalysisResult analyze(Graph graph) {
        int vertexCount = graph.getVertices().size();
        int edgeCount = graph.getEdges().size();
        boolean isConnected = checkConnectivity(graph);
        boolean hasCycle = detectCycle(graph);
        int diameter = calculateDiameter(graph);
        int components = countConnectedComponents(graph);

        return new AnalysisResult(vertexCount, edgeCount, isConnected, hasCycle, diameter, components);
    }

    private static boolean checkConnectivity(Graph graph) {
        if (graph.getVertices().isEmpty()) return true;

        Set<String> visited = new HashSet<>();
        String startId = graph.getVertices().keySet().iterator().next();
        dfs(graph, startId, visited);

        return visited.size() == graph.getVertices().size();
    }

    private static void dfs(Graph graph, String vertexId, Set<String> visited) {
        visited.add(vertexId);
        Graph.Vertex vertex = graph.getVertex(vertexId);
        for (Graph.Edge edge : graph.getEdgesFrom(vertex)) {
            String neighborId = edge.getOther(vertex).getId();
            if (!visited.contains(neighborId)) {
                dfs(graph, neighborId, visited);
            }
        }
    }

    private static int countConnectedComponents(Graph graph) {
        Set<String> visited = new HashSet<>();
        int components = 0;

        for (String vertexId : graph.getVertices().keySet()) {
            if (!visited.contains(vertexId)) {
                components++;
                dfs(graph, vertexId, visited);
            }
        }
        return components;
    }

    private static boolean detectCycle(Graph graph) {
        Set<String> visited = new HashSet<>();
        Set<String> recursionStack = new HashSet<>();

        for (String vertexId : graph.getVertices().keySet()) {
            if (dfsCycle(graph, vertexId, visited, recursionStack, null)) {
                return true;
            }
        }
        return false;
    }

    private static boolean dfsCycle(Graph graph, String vertexId, Set<String> visited,
                                    Set<String> recursionStack, String parentId) {
        visited.add(vertexId);
        recursionStack.add(vertexId);

        Graph.Vertex vertex = graph.getVertex(vertexId);
        for (Graph.Edge edge : graph.getEdgesFrom(vertex)) {
            String neighborId = edge.getOther(vertex).getId();

            if (!visited.contains(neighborId)) {
                if (dfsCycle(graph, neighborId, visited, recursionStack, vertexId)) {
                    return true;
                }
            } else if (recursionStack.contains(neighborId) && !neighborId.equals(parentId)) {
                return true;
            }
        }

        recursionStack.remove(vertexId);
        return false;
    }

    private static int calculateDiameter(Graph graph) {
        if (!checkConnectivity(graph)) return -1;

        int maxDistance = 0;
        List<String> vertices = new ArrayList<>(graph.getVertices().keySet());

        for (int i = 0; i < vertices.size(); i++) {
            Map<String, Double> distances = bfsDistances(graph, vertices.get(i));
            for (double d : distances.values()) {
                if (d < Double.MAX_VALUE) {
                    maxDistance = Math.max(maxDistance, (int) d);
                }
            }
        }
        return maxDistance;
    }

    private static Map<String, Double> bfsDistances(Graph graph, String startId) {
        Map<String, Double> distances = new HashMap<>();
        Queue<String> queue = new LinkedList<>();

        for (String id : graph.getVertices().keySet()) {
            distances.put(id, Double.MAX_VALUE);
        }
        distances.put(startId, 0.0);
        queue.add(startId);

        while (!queue.isEmpty()) {
            String currentId = queue.poll();
            Graph.Vertex current = graph.getVertex(currentId);
            double currentDist = distances.get(currentId);

            for (Graph.Edge edge : graph.getEdgesFrom(current)) {
                String neighborId = edge.getOther(current).getId();
                if (distances.get(neighborId) == Double.MAX_VALUE) {
                    distances.put(neighborId, currentDist + 1);
                    queue.add(neighborId);
                }
            }
        }
        return distances;
    }

    public record AnalysisResult(int vertexCount, int edgeCount, boolean isConnected,
                                 boolean hasCycle, int diameter, int components) {}
}