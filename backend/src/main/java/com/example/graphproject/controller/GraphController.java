package com.example.graphproject.controller;

import com.example.graphproject.builder.GraphBuilder;
import com.example.graphproject.dto.AnalyzeRequest;
import com.example.graphproject.dto.GraphDto;
import com.example.graphproject.dto.PathRequest;
import com.example.graphproject.model.Graph;
import com.example.graphproject.strategy.DijkstraStrategy;
import com.example.graphproject.strategy.ShortestPathStrategy;
import com.example.graphproject.visitor.GraphAnalyzer;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/graph")
@CrossOrigin(origins = "http://localhost:5500,http://127.0.0.1:5500")
public class GraphController {

    private final ShortestPathStrategy pathStrategy = new DijkstraStrategy();

    @PostMapping("/shortest-path")
    public ResponseEntity<Map<String, Object>> findShortestPath(@RequestBody PathRequest request) {
        Graph graph = GraphBuilder.buildFromDto(request.getGraph());

        var result = pathStrategy.findShortestPath(graph, request.getFrom(), request.getTo());

        Map<String, Object> response = new HashMap<>();
        response.put("path", result.path());
        response.put("distance", result.distance());

        return ResponseEntity.ok(response);
    }

    @PostMapping("/analyze")
    public ResponseEntity<GraphAnalyzer.AnalysisResult> analyzeGraph(@RequestBody AnalyzeRequest request) {
        Graph graph = GraphBuilder.buildFromDto(request.getGraph());
        var analysis = GraphAnalyzer.analyze(graph);
        return ResponseEntity.ok(analysis);
    }

    @PostMapping("/validate")
    public ResponseEntity<Map<String, Object>> validateGraph(@RequestBody GraphDto graphDto) {
        Graph graph = GraphBuilder.buildFromDto(graphDto);

        Map<String, Object> response = new HashMap<>();
        response.put("vertexCount", graph.getVertices().size());
        response.put("edgeCount", graph.getEdges().size());
        response.put("valid", true);

        return ResponseEntity.ok(response);
    }
}