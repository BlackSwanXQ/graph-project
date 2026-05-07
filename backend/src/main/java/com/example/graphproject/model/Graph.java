package com.example.graphproject.model;

import lombok.Data;
import java.util.*;

@Data
public class Graph {
    private Map<String, Vertex> vertices = new HashMap<>();
    private List<Edge> edges = new ArrayList<>();

    @Data
    public static class Vertex {
        private final String id;
        private final String label;
    }

    @Data
    public static class Edge {
        private final String id;
        private final Vertex from;
        private final Vertex to;
        private final double weight;

        public Edge(String id, Vertex from, Vertex to, double weight) {
            this.id = id;
            this.from = from;
            this.to = to;
            this.weight = weight;
        }

        public Vertex getOther(Vertex v) {
            return v.equals(from) ? to : from;
        }
    }

    public void addVertex(Vertex v) {
        vertices.put(v.getId(), v);
    }

    public void addEdge(Edge e) {
        edges.add(e);
    }

    public Vertex getVertex(String id) {
        return vertices.get(id);
    }

    public List<Edge> getEdgesFrom(Vertex v) {
        return edges.stream()
                .filter(e -> e.getFrom().equals(v) || e.getTo().equals(v))
                .toList();
    }
}