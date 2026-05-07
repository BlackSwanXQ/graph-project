package com.example.graphproject.strategy;

import com.example.graphproject.model.Graph;

import java.util.List;

public interface ShortestPathStrategy {
    PathResult findShortestPath(Graph graph, String fromId, String toId);

    record PathResult(List<String> path, double distance) {}
}