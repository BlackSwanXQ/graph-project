package com.example.graphproject.dto;

import lombok.Data;

import java.util.List;

@Data
public class GraphDto {
    private List<VertexDto> vertices;
    private List<EdgeDto> edges;
}