package com.example.graphproject.dto;

import com.example.graphproject.dto.GraphDto;
import lombok.Data;

@Data
public class PathRequest {
    private GraphDto graph;
    private String from;
    private String to;
}