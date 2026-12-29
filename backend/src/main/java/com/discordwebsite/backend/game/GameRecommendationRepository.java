package com.discordwebsite.backend.game;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface GameRecommendationRepository extends JpaRepository<GameRecommendation, Long> {

    @Query("""
            select g from GameRecommendation g
            where (:genre = '' or lower(g.genre) = lower(:genre))
              and (:platform = '' or lower(g.platform) = lower(:platform))
              and (
                    :query = ''
                    or lower(g.gameName) like lower(concat('%', :query, '%'))
                    or lower(g.whyRecommend) like lower(concat('%', :query, '%'))
                  )
            order by g.createdAt desc
            """)
    List<GameRecommendation> search(
            @Param("genre") String genre,
            @Param("platform") String platform,
            @Param("query") String query
    );
}
