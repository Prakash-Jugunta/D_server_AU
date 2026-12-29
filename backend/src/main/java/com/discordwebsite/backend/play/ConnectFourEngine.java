package com.discordwebsite.backend.play;

import java.util.Arrays;

public class ConnectFourEngine {

    public static final int ROWS = 6;
    public static final int COLS = 7;
    public static final int EMPTY = 0;
    public static final int RED = 1;
    public static final int GOLD = 2;

    private final int[][] board = new int[ROWS][COLS];
    private int currentPlayer = RED;
    private Integer winner;
    private boolean draw;
    private int moves;

    public boolean drop(int column) {
        if (winner != null || draw || column < 0 || column >= COLS) {
            return false;
        }

        for (int row = ROWS - 1; row >= 0; row--) {
            if (board[row][column] == EMPTY) {
                board[row][column] = currentPlayer;
                moves++;
                if (hasWon(row, column, currentPlayer)) {
                    winner = currentPlayer;
                } else if (moves == ROWS * COLS) {
                    draw = true;
                } else {
                    currentPlayer = currentPlayer == RED ? GOLD : RED;
                }
                return true;
            }
        }
        return false;
    }

    public int[][] snapshot() {
        int[][] copy = new int[ROWS][COLS];
        for (int row = 0; row < ROWS; row++) {
            copy[row] = Arrays.copyOf(board[row], COLS);
        }
        return copy;
    }

    public int getCurrentPlayer() {
        return currentPlayer;
    }

    public Integer getWinner() {
        return winner;
    }

    public boolean isDraw() {
        return draw;
    }

    public boolean isFinished() {
        return winner != null || draw;
    }

    public int getMoves() {
        return moves;
    }

    public void reset() {
        for (int row = 0; row < ROWS; row++) {
            Arrays.fill(board[row], EMPTY);
        }
        currentPlayer = RED;
        winner = null;
        draw = false;
        moves = 0;
    }

    private boolean hasWon(int row, int column, int player) {
        return count(row, column, 0, 1, player) + count(row, column, 0, -1, player) - 1 >= 4
                || count(row, column, 1, 0, player) + count(row, column, -1, 0, player) - 1 >= 4
                || count(row, column, 1, 1, player) + count(row, column, -1, -1, player) - 1 >= 4
                || count(row, column, 1, -1, player) + count(row, column, -1, 1, player) - 1 >= 4;
    }

    private int count(int row, int column, int dRow, int dCol, int player) {
        int total = 0;
        int r = row;
        int c = column;
        while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] == player) {
            total++;
            r += dRow;
            c += dCol;
        }
        return total;
    }
}
