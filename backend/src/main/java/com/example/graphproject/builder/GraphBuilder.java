package com.example.graphproject.builder;

import com.example.graphproject.dto.GraphDto;
import com.example.graphproject.model.Graph;

public class GraphBuilder {

    public static Graph buildFromDto(GraphDto dto) {
        Graph graph = new Graph();

        // Сначала добавляем все вершины
        for (var vDto : dto.getVertices()) {
            Graph.Vertex vertex = new Graph.Vertex(vDto.getId(), vDto.getLabel());
            graph.addVertex(vertex);
        }

        // Потом добавляем рёбра
        for (var eDto : dto.getEdges()) {
            Graph.Vertex from = graph.getVertex(eDto.getFrom());
            Graph.Vertex to = graph.getVertex(eDto.getTo());

            if (from != null && to != null) {
                String edgeId = "e" + (graph.getEdges().size() + 1);
                Graph.Edge edge = new Graph.Edge(edgeId, from, to, eDto.getWeight());
                graph.addEdge(edge);
            }
        }

        return graph;
    }
}