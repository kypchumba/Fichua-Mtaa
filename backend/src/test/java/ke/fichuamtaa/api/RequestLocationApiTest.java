package ke.fichuamtaa.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

class RequestLocationApiTest {
  @Test
  void requestSubmissionPassesOptionalCoordinatesToPersistenceAndResponse() {
    AppUser citizen = new AppUser("Citizen", "citizen@example.test", "hash", Role.CITIZEN);
    citizen.id = 31L;
    ServiceRequest[] savedRequest = new ServiceRequest[1];
    List<RequestHistory> savedHistory = new ArrayList<>();

    UserRepository users =
        proxy(
            UserRepository.class,
            (method, arguments) ->
                "findByEmailIgnoreCase".equals(method)
                    ? Optional.of(citizen)
                    : defaultValue());
    RequestRepository requests =
        proxy(
            RequestRepository.class,
            (method, arguments) -> {
              if ("save".equals(method)) {
                savedRequest[0] = (ServiceRequest) arguments[0];
                savedRequest[0].id = 72L;
                return savedRequest[0];
              }
              return defaultValue();
            });
    HistoryRepository history =
        proxy(
            HistoryRepository.class,
            (method, arguments) -> {
              if ("save".equals(method)) {
                savedHistory.add((RequestHistory) arguments[0]);
                return arguments[0];
              }
              if ("findByRequestIdOrderByChangedAtAsc".equals(method)) {
                return savedHistory;
              }
              return defaultValue();
            });
    ApiController controller =
        new ApiController(users, requests, history, null, null, null, null, null, null,
            false, "lax", "", "", "");

    var authentication =
        UsernamePasswordAuthenticationToken.authenticated(
            "citizen@example.test", null, List.of());
    ApiController.CreateRequest input =
        new ApiController.CreateRequest(
            "Streetlight outage",
            "Street Lighting",
            "Nairobi CBD",
            "A streetlight has been out for several days.",
            null,
            -1.286389,
            36.817223);

    var response = controller.create(input, authentication);

    assertEquals(HttpStatus.CREATED, response.getStatusCode());
    assertNotNull(savedRequest[0]);
    assertEquals(-1.286389, savedRequest[0].latitude);
    assertEquals(36.817223, savedRequest[0].longitude);
    assertEquals(-1.286389, response.getBody().latitude());
    assertEquals(36.817223, response.getBody().longitude());
  }

  private <T> T proxy(Class<T> type, RepositoryInvocation invocation) {
    Object value =
        Proxy.newProxyInstance(
            type.getClassLoader(),
            new Class<?>[] {type},
            (proxy, method, arguments) ->
                invocation.invoke(method.getName(), arguments == null ? new Object[0] : arguments));
    return type.cast(value);
  }

  private Object defaultValue() {
    return null;
  }

  @FunctionalInterface
  private interface RepositoryInvocation {
    Object invoke(String method, Object[] arguments);
  }
}