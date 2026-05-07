package com.example.graphproject.dto;

import lombok.Data;

@Data
public class EdgeDto {
    private String from;
    private String to;
    private double weight;
}