package com.example.graphproject.strategy;

import com.example.graphproject.model.Graph;

import java.util.*;

public class DijkstraStrategy implements ShortestPathStrategy {

    @Override
    public PathResult findShortestPath(Graph graph, String fromId, String toId) {
        Graph.Vertex start = graph.getVertex(fromId);
        Graph.Vertex end = graph.getVertex(toId);

        if (start == null || end == null) {
            return new PathResult(Collections.emptyList(), -1);
        }

        Map<String, Double> distances = new HashMap<>();
        Map<String, String> previous = new HashMap<>();
        PriorityQueue<String> pq = new PriorityQueue<>(Comparator.comparingDouble(distances::get));

        for (String vertexId : graph.getVertices().keySet()) {
            distances.put(vertexId, Double.MAX_VALUE);
        }
        distances.put(start.getId(), 0.0);
        pq.add(start.getId());

        while (!pq.isEmpty()) {
            String currentId = pq.poll();
            if (currentId.equals(end.getId())) break;

            Graph.Vertex current = graph.getVertex(currentId);
            for (Graph.Edge edge : graph.getEdgesFrom(current)) {
                Graph.Vertex neighbor = edge.getOther(current);
                double newDist = distances.get(currentId) + edge.getWeight();

                if (newDist < distances.get(neighbor.getId())) {
                    distances.put(neighbor.getId(), newDist);
                    previous.put(neighbor.getId(), currentId);
                    pq.add(neighbor.getId());
                }
            }
        }

        if (distances.get(end.getId()) == Double.MAX_VALUE) {
            return new PathResult(Collections.emptyList(), -1);
        }

        List<String> path = new ArrayList<>();
        String current = end.getId();
        while (current != null) {
            path.add(0, current);
            current = previous.get(current);
        }

        return new PathResult(path, distances.get(end.getId()));
    }
}