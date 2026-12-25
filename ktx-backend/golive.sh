#!/bin/sh
set -eu

required_env() {
    value=$(printenv "$1") || value=
    if [ -z "$value" ]; then
        echo "Missing $1 for $KTX_SERVICE" >&2
        exit 1
    fi
    printf '%s' "$value"
}

case "$KTX_SERVICE" in
    api-gateway)
        : "${JWT_SECRET:?Missing JWT_SECRET}"
        : "${ADMIN_ORIGIN:?Missing ADMIN_ORIGIN}"
        : "${STUDENT_ORIGIN:?Missing STUDENT_ORIGIN}"
        dependencies="auth student room contract billing"
        ;;
    auth-service)
        : "${JWT_SECRET:?Missing JWT_SECRET}"
        if [ -z "${STUDENT_PORTAL_URL:-}" ]; then
            : "${STUDENT_ORIGIN:?Set STUDENT_ORIGIN or STUDENT_PORTAL_URL}"
            export STUDENT_PORTAL_URL="${STUDENT_ORIGIN%/}/login"
        fi
        if [ -z "${MAIL_USERNAME:-}" ]; then
            export MANAGEMENT_HEALTH_MAIL_ENABLED=false
        fi
        dependencies="student"
        ;;
    student-service)  dependencies="auth contract" ;;
    room-service)     dependencies="" ;;
    contract-service)
        : "${BILLING_SERVICE_URL:?Missing BILLING_SERVICE_URL for contract-service}"
        dependencies="student room billing"
        ;;
    billing-service)  dependencies="student room contract" ;;
    *)
        echo "Unknown KTX_SERVICE: $KTX_SERVICE" >&2
        exit 1
        ;;
esac

if [ "$KTX_SERVICE" != api-gateway ]; then
    db=KTX_$(printf '%s' "${KTX_SERVICE%-service}" | tr '[:lower:]' '[:upper:]')
    host=$(required_env "${db}_HOST")
    port=$(required_env "${db}_PORT")
    name=$(required_env "${db}_NAME")
    DB_USERNAME=$(required_env "${db}_USERNAME")
    DB_PASSWORD=$(required_env "${db}_PASSWORD")
    export DB_USERNAME DB_PASSWORD
    export SPRING_DATASOURCE_URL="jdbc:postgresql://$host:$port/$name"
fi

set --
for service in $dependencies; do
    key=$(printf '%s' "$service" | tr '[:lower:]' '[:upper:]')
    url=$(printenv "${key}_SERVICE_URL") || url=
    if [ -z "$url" ]; then
        echo "Missing ${key}_SERVICE_URL. Calls to $service-service will fail until configured." >&2
        continue
    fi
    set -- "$@" "--spring.cloud.discovery.client.simple.instances.$service-service[0].uri=$url"
done

exec java -XX:MaxRAMPercentage=70 -jar "$KTX_SERVICE"/target/"$KTX_SERVICE"-*.jar \
    --server.address=0.0.0.0 --server.port="${PORT:?Missing PORT}" "$@"
