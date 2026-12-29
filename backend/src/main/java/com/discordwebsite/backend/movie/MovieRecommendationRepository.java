package com.discordwebsite.backend.movie;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface MovieRecommendationRepository extends JpaRepository<MovieRecommendation, Long> {

    List<MovieRecommendation> findAllByOrderByCreatedAtDesc();

    @Query("""
            select m from MovieRecommendation m
            where (:genre is null or lower(m.genre) = lower(:genre))
              and (
                    :query is null
                    or lower(m.title) like lower(concat('%', :query, '%'))
                    or lower(m.review) like lower(concat('%', :query, '%'))
                  )
            order by m.createdAt desc
            """)
    List<MovieRecommendation> search(
            @Param("genre") String genre,
            @Param("query") String query
    );
}
